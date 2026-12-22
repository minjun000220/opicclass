import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, DATA_DIR, DATABASE_URL, DB_REGION } from './db.js';
import { translateSentences, saveTranslation } from './translate.js';
import { aiEnabled, gradeMock, checkScript, transcribe, sentenceFeedback } from './ai.js';
import { ALL_SENTENCE_IDS, findSentence } from '../shared/sentences.js';
import { isKoreanWord } from '../shared/compare.js';
import { getTopicTemplate } from '../shared/bank.js';
import { QTYPE_IDS } from '../shared/qtypes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// JWT 비밀키
//  1) JWT_SECRET 환경변수 (권장)
//  2) Postgres 사용 시: DB 접속 주소에서 파생 (서버리스라 파일 저장 불가)
//  3) 로컬 SQLite: data 폴더에 한 번 만들어 저장
function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (DATABASE_URL) return crypto.createHash('sha256').update(`opicisgood:${DATABASE_URL}`).digest('hex');
  const file = path.join(DATA_DIR, '.jwt_secret');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const s = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, s, { mode: 0o600 });
  return s;
}
const SECRET = loadSecret();
const COOKIE = 'opic_token';

export const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// ---------- helpers ----------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// 모든 라우트는 async: 에러를 Express 에러 핸들러로 넘긴다.
const routes = express.Router();
for (const m of ['get', 'post', 'put', 'patch', 'delete']) {
  const orig = routes[m].bind(routes);
  routes[m] = (p, ...handlers) =>
    orig(p, ...handlers.map((h) => (req, res, next) => Promise.resolve(h(req, res, next)).catch(next)));
}

// 요청마다 DB 준비
app.use('/api', async (req, _res, next) => {
  try {
    req.db = await getDb();
    next();
  } catch (e) {
    console.error('DB 연결 실패:', e);
    next(new HttpError(503, '데이터베이스에 연결하지 못했습니다. 서버 설정(DATABASE_URL)을 확인하세요.'));
  }
});

// 관리자는 DB 에서는 role 이 'teacher' 지만 is_admin 으로 구분해 앱 안에서는 'admin' 으로 다룬다.
const normUser = (u) => u && (Number(u.is_admin) ? { ...u, role: 'admin' } : u);
const isPending = (u) => u.role === 'teacher' && !Number(u.approved);
const publicUser = (u) => u && { id: u.id, role: u.role, username: u.username, name: u.name, pending: isPending(u) || undefined };
// 최고 관리자 아이디. 이 아이디로 처음 가입한 계정이 관리자가 된다 (관리자가 아직 없을 때만).
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || 'minjun0220').toLowerCase();
const COUNT = (sql) => `CAST((${sql}) AS INTEGER)`;

function setSession(req, res, user) {
  const token = jwt.sign({ uid: user.id }, SECRET, { expiresIn: '30d' });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge: 30 * 24 * 3600 * 1000,
  });
}

async function currentUser(req) {
  const token = req.cookies[COOKIE];
  if (!token) return null;
  try {
    const { uid } = jwt.verify(token, SECRET);
    return normUser(await req.db.get('SELECT * FROM users WHERE id = ?', uid)) || null;
  } catch {
    return null;
  }
}

async function auth(req, _res, next) {
  const user = await currentUser(req);
  if (!user) throw new HttpError(401, '로그인이 필요합니다.');
  if (isPending(user)) throw new HttpError(403, '관리자 승인을 기다리고 있어요. 승인되면 사용할 수 있어요.');
  req.user = user;
  next();
}

function adminOnly(req, _res, next) {
  if (req.user.role !== 'admin') throw new HttpError(403, '관리자만 할 수 있습니다.');
  next();
}

function teacherOnly(req, _res, next) {
  if (req.user.role !== 'teacher') throw new HttpError(403, '강사만 할 수 있습니다.');
  next();
}

async function getSpace(db, linkId, user) {
  const link = await db.get("SELECT * FROM links WHERE id = ? AND status = 'accepted'", Number(linkId) || 0);
  if (!link || (link.teacher_id !== user.id && link.student_id !== user.id)) {
    throw new HttpError(404, '학생 공간을 찾을 수 없습니다.');
  }
  return link;
}
async function getTopic(db, topicId, user) {
  const topic = await db.get('SELECT * FROM topics WHERE id = ?', Number(topicId) || 0);
  if (!topic) throw new HttpError(404, '주제를 찾을 수 없습니다.');
  const link = await getSpace(db, topic.link_id, user);
  return { topic, link };
}
async function getQuestion(db, qid, user) {
  const q = await db.get('SELECT * FROM questions WHERE id = ?', Number(qid) || 0);
  if (!q) throw new HttpError(404, '문제를 찾을 수 없습니다.');
  const { topic, link } = await getTopic(db, q.topic_id, user);
  return { q, topic, link };
}
const requireTeacherOf = (link, user) => {
  if (link.teacher_id !== user.id) throw new HttpError(403, '담당 강사만 수정할 수 있습니다.');
};

const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const qtype = (v) => (QTYPE_IDS.includes(v) ? v : 'etc');

// ---------- auth ----------
routes.post('/auth/signup', async (req, res) => {
  const role = req.body.role === 'teacher' ? 'teacher' : 'student';
  const username = str(req.body.username, 40).trim();
  const name = str(req.body.name, 40).trim();
  const password = str(req.body.password, 200);
  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) throw new HttpError(400, '아이디는 영문/숫자 3~30자로 입력하세요.');
  if (!name) throw new HttpError(400, '이름을 입력하세요.');
  if (password.length < 6) throw new HttpError(400, '비밀번호는 6자 이상이어야 합니다.');
  if (await req.db.get('SELECT 1 AS x FROM users WHERE lower(username) = lower(?)', username)) {
    throw new HttpError(409, '이미 사용 중인 아이디입니다.');
  }
  const hash = await bcrypt.hash(password, 10);
  const makeAdmin = username.toLowerCase() === ADMIN_USERNAME && !(await req.db.get('SELECT 1 AS x FROM users WHERE is_admin = 1'));
  // 새 강사 계정은 관리자 승인 후에 쓸 수 있다. 학생은 바로 사용.
  const user = normUser(await req.db.get(
    'INSERT INTO users (role, username, password_hash, name, is_admin, approved) VALUES (?, ?, ?, ?, ?, ?) RETURNING *',
    makeAdmin ? 'teacher' : role, username, hash, name, makeAdmin ? 1 : 0, makeAdmin || role === 'student' ? 1 : 0,
  ));
  setSession(req, res, user);
  res.json({ user: publicUser(user) });
});

routes.post('/auth/login', async (req, res) => {
  const user = normUser(await req.db.get('SELECT * FROM users WHERE lower(username) = lower(?)', str(req.body.username, 40).trim()));
  if (!user || !(await bcrypt.compare(str(req.body.password, 200), user.password_hash))) {
    throw new HttpError(401, '아이디 또는 비밀번호가 올바르지 않습니다.');
  }
  setSession(req, res, user);
  res.json({ user: publicUser(user) });
});

routes.post('/auth/logout', async (_req, res) => {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

routes.get('/auth/me', async (req, res) => {
  res.json({ user: publicUser(await currentUser(req)) || null });
});

// ---------- links (친구 요청) ----------
// 학생에게는 공개된 문제만 센다.
const linkCounts = (alias, onlyVisible) => {
  const v = onlyVisible ? ' AND q.visible = 1' : '';
  return `
  ${COUNT(`SELECT COUNT(DISTINCT tp.id) FROM topics tp ${onlyVisible ? 'JOIN questions q ON q.topic_id = tp.id' : ''} WHERE tp.link_id = ${alias}.id${v}`)} AS topic_count,
  ${COUNT(`SELECT COUNT(*) FROM questions q JOIN topics tp ON q.topic_id = tp.id WHERE tp.link_id = ${alias}.id${v}`)} AS question_count,
  ${COUNT(`SELECT COUNT(*) FROM questions q JOIN topics tp ON q.topic_id = tp.id WHERE tp.link_id = ${alias}.id AND trim(q.script) <> ''${v}`)} AS script_count`;
};

routes.get('/links', auth, async (req, res) => {
  const u = req.user;
  const rows =
    u.role === 'teacher'
      ? await req.db.all(`
          SELECT l.*, s.name AS other_name, s.username AS other_username, ${linkCounts('l', false)}
          FROM links l JOIN users s ON s.id = l.student_id
          WHERE l.teacher_id = ? AND l.status <> 'rejected'
          ORDER BY CASE WHEN l.status = 'pending' THEN 0 ELSE 1 END, s.name`, u.id)
      : await req.db.all(`
          SELECT l.*, t.name AS other_name, t.username AS other_username, ${linkCounts('l', true)}
          FROM links l JOIN users t ON t.id = l.teacher_id
          WHERE l.student_id = ?
          ORDER BY l.created_at DESC`, u.id);
  res.json({ links: rows });
});

routes.post('/links', auth, async (req, res) => {
  if (req.user.role !== 'student') throw new HttpError(403, '학생 계정만 강사에게 요청할 수 있습니다.');
  const teacher = await req.db.get(
    "SELECT * FROM users WHERE lower(username) = lower(?) AND role = 'teacher' AND is_admin = 0 AND approved = 1",
    str(req.body.teacherUsername, 40).trim(),
  );
  if (!teacher) throw new HttpError(404, '해당 아이디의 강사를 찾을 수 없습니다.');
  const existing = await req.db.get('SELECT * FROM links WHERE teacher_id = ? AND student_id = ?', teacher.id, req.user.id);
  const message = str(req.body.message, 200);
  if (existing) {
    if (existing.status === 'accepted') throw new HttpError(409, '이미 연결된 강사입니다.');
    await req.db.run("UPDATE links SET status = 'pending', message = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?", message, existing.id);
  } else {
    await req.db.run('INSERT INTO links (teacher_id, student_id, message) VALUES (?, ?, ?)', teacher.id, req.user.id, message);
  }
  res.json({ ok: true });
});

routes.post('/links/:id/:action(accept|reject)', auth, teacherOnly, async (req, res) => {
  const link = await req.db.get('SELECT * FROM links WHERE id = ? AND teacher_id = ?', Number(req.params.id) || 0, req.user.id);
  if (!link) throw new HttpError(404, '요청을 찾을 수 없습니다.');
  if (req.params.action === 'accept') {
    await req.db.run("UPDATE links SET status = 'accepted', accepted_at = CURRENT_TIMESTAMP WHERE id = ?", link.id);
  } else {
    await req.db.run("UPDATE links SET status = 'rejected' WHERE id = ?", link.id);
  }
  res.json({ ok: true });
});

routes.delete('/links/:id', auth, async (req, res) => {
  const link = await req.db.get('SELECT * FROM links WHERE id = ?', Number(req.params.id) || 0);
  if (!link || (link.teacher_id !== req.user.id && link.student_id !== req.user.id)) throw new HttpError(404, '연결을 찾을 수 없습니다.');
  await req.db.run('DELETE FROM links WHERE id = ?', link.id);
  res.json({ ok: true });
});

// ---------- 학생 공간 ----------
// 학생은 공개된 문제가 하나라도 있는 주제만, 공개된 문제만 본다.
const isTeacherOf = (link, user) => link.teacher_id === user.id;

async function spaceSummary(db, link, user) {
  const v = isTeacherOf(link, user) ? '' : ' AND q.visible = 1';
  // 서로 독립적인 쿼리는 동시에 보낸다.
  let [teacher, student, topics] = await Promise.all([
    db.get('SELECT * FROM users WHERE id = ?', link.teacher_id),
    db.get('SELECT * FROM users WHERE id = ?', link.student_id),
    db.all(`
    SELECT t.*,
      ${COUNT(`SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id${v}`)} AS question_count,
      ${COUNT(`SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id AND q.visible = 1`)} AS visible_count,
      ${COUNT(`SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id AND trim(q.script) <> ''${v}`)} AS script_count
    FROM topics t WHERE t.link_id = ? ORDER BY t.sort, t.id`, link.id),
  ]);
  if (!isTeacherOf(link, user)) topics = topics.filter((t) => t.question_count > 0);
  return { link: { id: link.id, created_at: link.created_at, mock_enabled: !!Number(link.mock_enabled), sentence_enabled: !!Number(link.sentence_enabled) }, teacher: publicUser(teacher), student: publicUser(student), topics };
}

routes.get('/spaces/:linkId', auth, async (req, res) => {
  res.json(await spaceSummary(req.db, await getSpace(req.db, req.params.linkId, req.user), req.user));
});

async function insertTopic(q, linkId, { title, category, questions }) {
  const { s } = await q.get('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM topics WHERE link_id = ?', linkId);
  const { id } = await q.get('INSERT INTO topics (link_id, title, category, sort) VALUES (?, ?, ?, ?) RETURNING id', linkId, title, category || '', s);
  const list = questions || [];
  if (list.length) {
    // 한 번에 여러 행 삽입
    // 문제 은행에서 가져온 문제는 처음엔 학생에게 숨김. 강사가 골라서 공개한다.
    const values = list.map(() => '(?, 3, ?, ?, ?, 0, ?)').join(', ');
    const params = list.flatMap((qq, i) => [id, qq.qtype, qq.text, qq.ko || '', i]);
    await q.run(`INSERT INTO questions (topic_id, level, qtype, text, ko, visible, sort) VALUES ${values}`, ...params);
  }
  return Number(id);
}

routes.post('/spaces/:linkId/topics', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  requireTeacherOf(link, req.user);
  const keys = Array.isArray(req.body.templateKeys) ? req.body.templateKeys : [];
  const ids = await req.db.tx(async (q) => {
    // 같은 학생 공간에 대한 동시 요청(더블클릭 등)을 한 줄로 세워 중복 생성을 막는다.
    if (req.db.kind === 'postgres') await q.get('SELECT id FROM links WHERE id = ? FOR UPDATE', link.id);
    if (keys.length) {
      const existing = new Set((await q.all('SELECT title FROM topics WHERE link_id = ?', link.id)).map((t) => t.title));
      const out = [];
      for (const t of keys.map(getTopicTemplate).filter((t) => t && !existing.has(t.title))) {
        existing.add(t.title);
        out.push(await insertTopic(q, link.id, { ...t, questions: req.body.withQuestions === false ? [] : t.questions }));
      }
      return out;
    }
    const title = str(req.body.title, 60).trim();
    if (!title) throw new HttpError(400, '주제 이름을 입력하세요.');
    if (await q.get('SELECT id FROM topics WHERE link_id = ? AND title = ?', link.id, title)) {
      throw new HttpError(409, '같은 이름의 주제가 이미 있어요.');
    }
    return [await insertTopic(q, link.id, { title, category: str(req.body.category, 30) })];
  });
  res.json({ ids, ...(await spaceSummary(req.db, link, req.user)) });
});

routes.patch('/topics/:id', auth, async (req, res) => {
  const { topic, link } = await getTopic(req.db, req.params.id, req.user);
  requireTeacherOf(link, req.user);
  const title = str(req.body.title, 60).trim() || topic.title;
  const category = req.body.category !== undefined ? str(req.body.category, 30) : topic.category;
  await req.db.run('UPDATE topics SET title = ?, category = ? WHERE id = ?', title, category, topic.id);
  res.json({ ok: true });
});

routes.delete('/topics/:id', auth, async (req, res) => {
  const { topic, link } = await getTopic(req.db, req.params.id, req.user);
  requireTeacherOf(link, req.user);
  await req.db.run('DELETE FROM topics WHERE id = ?', topic.id);
  res.json({ ok: true });
});

routes.post('/spaces/:linkId/topics/reorder', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  requireTeacherOf(link, req.user);
  const ids = (req.body.ids || []).map(Number);
  await req.db.tx(async (q) => {
    for (let i = 0; i < ids.length; i++) await q.run('UPDATE topics SET sort = ? WHERE id = ? AND link_id = ?', i, ids[i], link.id);
  });
  res.json({ ok: true });
});

// ---------- 문제 / 스크립트 ----------
routes.get('/topics/:id/questions', auth, async (req, res) => {
  const { topic, link } = await getTopic(req.db, req.params.id, req.user);
  const v = isTeacherOf(link, req.user) ? '' : ' AND visible = 1';
  const questions = await req.db.all(`SELECT * FROM questions WHERE topic_id = ?${v} ORDER BY sort, id`, topic.id);
  res.json({ topic, questions });
});

routes.post('/topics/:id/questions', auth, async (req, res) => {
  const { topic, link } = await getTopic(req.db, req.params.id, req.user);
  requireTeacherOf(link, req.user);
  const text = str(req.body.text, 2000).trim();
  if (!text) throw new HttpError(400, '문제를 입력하세요.');
  const { s } = await req.db.get('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM questions WHERE topic_id = ?', topic.id);
  const question = await req.db.get(
    'INSERT INTO questions (topic_id, level, qtype, text, ko, script, visible, sort) VALUES (?, 3, ?, ?, ?, ?, ?, ?) RETURNING *',
    topic.id, qtype(req.body.qtype), text, str(req.body.ko, 500).trim(), str(req.body.script), req.body.visible === false ? 0 : 1, s,
  );
  res.json({ question });
});

routes.patch('/questions/:id', auth, async (req, res) => {
  const { q, link } = await getQuestion(req.db, req.params.id, req.user);
  // 학생은 공개된 문제의 스크립트만 고칠 수 있다.
  if (link.teacher_id !== req.user.id) {
    if (link.student_id !== req.user.id || !Number(q.visible)) throw new HttpError(403, '이 문제는 수정할 수 없습니다.');
    if (typeof req.body.script !== 'string') throw new HttpError(400, '학생은 스크립트만 수정할 수 있어요.');
    const script = str(req.body.script);
    if (script === q.script) return res.json({ question: q });
    const question = await req.db.get(
      "UPDATE questions SET script = ?, ai_grade = '', script_by = 'student', updated_at = CURRENT_TIMESTAMP WHERE id = ? RETURNING *",
      script, q.id,
    );
    return res.json({ question });
  }
  const b = req.body;
  const scriptChanged = b.script !== undefined && str(b.script) !== q.script;
  const question = await req.db.get(
    'UPDATE questions SET qtype = ?, ko = ?, visible = ?, text = ?, script = ?, memo = ?, ai_grade = ?, script_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? RETURNING *',
    b.qtype !== undefined ? qtype(b.qtype) : q.qtype,
    b.ko !== undefined ? str(b.ko, 500).trim() : q.ko,
    b.visible !== undefined ? (b.visible ? 1 : 0) : q.visible,
    b.text !== undefined ? str(b.text, 2000).trim() || q.text : q.text,
    b.script !== undefined ? str(b.script) : q.script,
    b.memo !== undefined ? str(b.memo, 5000) : q.memo,
    // 스크립트가 바뀌면 이전 AI 예상 등급은 지운다.
    scriptChanged ? '' : q.ai_grade || '',
    // 강사가 스크립트를 고치면 '학생 수정' 표시는 지운다.
    scriptChanged ? '' : q.script_by || '',
    q.id,
  );
  res.json({ question });
});

// 주제 안 문제 공개/숨김 일괄 변경. ids 가 없으면 주제 전체.
routes.post('/topics/:id/visibility', auth, async (req, res) => {
  const { topic, link } = await getTopic(req.db, req.params.id, req.user);
  requireTeacherOf(link, req.user);
  const visible = req.body.visible ? 1 : 0;
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : null;
  if (ids && ids.length) {
    await req.db.run(`UPDATE questions SET visible = ? WHERE topic_id = ? AND id IN (${ids.map(() => '?').join(',')})`, visible, topic.id, ...ids);
  } else if (!ids) {
    await req.db.run('UPDATE questions SET visible = ? WHERE topic_id = ?', visible, topic.id);
  }
  res.json({ ok: true });
});

routes.delete('/questions/:id', auth, async (req, res) => {
  const { q, link } = await getQuestion(req.db, req.params.id, req.user);
  requireTeacherOf(link, req.user);
  await req.db.run('DELETE FROM questions WHERE id = ?', q.id);
  res.json({ ok: true });
});

// PDF 정리용: 공간 전체 스크립트
routes.get('/spaces/:linkId/export', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  const summary = await spaceSummary(req.db, link, req.user);
  const questions = await req.db.all(`
    SELECT q.* FROM questions q JOIN topics t ON t.id = q.topic_id
    WHERE t.link_id = ?${isTeacherOf(link, req.user) ? '' : ' AND q.visible = 1'} ORDER BY t.sort, t.id, q.sort, q.id`, link.id);
  res.json({ ...summary, questions });
});

// ---------- 설문 전략 ----------
routes.get('/spaces/:linkId/survey', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  const row = await req.db.get('SELECT * FROM surveys WHERE link_id = ?', link.id);
  res.json({ survey: row ? JSON.parse(row.data) : null, updated_at: row?.updated_at || null });
});

routes.put('/spaces/:linkId/survey', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  requireTeacherOf(link, req.user);
  const data = JSON.stringify(req.body.survey || {});
  if (data.length > 50000) throw new HttpError(400, '설문 데이터가 너무 큽니다.');
  await req.db.run(`INSERT INTO surveys (link_id, data, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(link_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`, link.id, data);
  res.json({ ok: true });
});

// ---------- 암기 연습 ----------
// 스크립트가 있는 문제 목록 + 문제별 연습 기록 요약 (학생은 공개된 문제만)
routes.get('/spaces/:linkId/practice', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  const v = isTeacherOf(link, req.user) ? '' : ' AND q.visible = 1';
  const [questions, stats] = await Promise.all([
    req.db.all(`
      SELECT q.id, q.topic_id, q.qtype, q.text, q.ko, q.script, q.visible, t.title AS topic_title
      FROM questions q JOIN topics t ON t.id = q.topic_id
      WHERE t.link_id = ? AND trim(q.script) <> ''${v}
      ORDER BY t.sort, t.id, q.sort, q.id`, link.id),
    req.db.all(`
      SELECT question_id, ${COUNT('COUNT(*)')} AS tries, ${COUNT('MAX(score)')} AS best,
        MAX(created_at) AS last_at
      FROM practice_logs WHERE link_id = ? GROUP BY question_id`, link.id),
  ]);
  const last = await req.db.all(`
    SELECT p.question_id, p.score, p.mode FROM practice_logs p
    WHERE p.link_id = ? AND p.id = (SELECT MAX(x.id) FROM practice_logs x WHERE x.question_id = p.question_id AND x.link_id = p.link_id)`, link.id);
  const lastBy = Object.fromEntries(last.map((r) => [r.question_id, r]));
  const statBy = Object.fromEntries(stats.map((r) => [r.question_id, { ...r, last: lastBy[r.question_id]?.score ?? null, last_mode: lastBy[r.question_id]?.mode ?? null }]));
  res.json({ questions: questions.map((q) => ({ ...q, stats: statBy[q.id] || null })) });
});

routes.post('/questions/:id/practice', auth, async (req, res) => {
  const { q, link } = await getQuestion(req.db, req.params.id, req.user);
  if (link.student_id !== req.user.id) throw new HttpError(403, '학생만 연습 기록을 저장할 수 있습니다.');
  if (!Number(q.visible) || !q.script.trim()) throw new HttpError(400, '연습할 수 없는 문제입니다.');
  const n = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
  const mode = ['read', 'hint', 'hidden'].includes(req.body.mode) ? req.body.mode : 'hidden';
  await req.db.run(
    'INSERT INTO practice_logs (link_id, question_id, mode, score, missed, unclear, total) VALUES (?, ?, ?, ?, ?, ?, ?)',
    link.id, q.id, mode, n(req.body.score, 100), n(req.body.missed, 5000), n(req.body.unclear, 5000), n(req.body.total, 5000),
  );
  res.json({ ok: true });
});

// ---------- 문장 연습 ----------
// 문장은 shared/sentences.js 에 있다. 서버는 열림 여부, 연습 기록, AI 피드백만 맡는다.
const canUseSentences = (link, user) => link.teacher_id === user.id || Number(link.sentence_enabled);

routes.put('/spaces/:linkId/sentences', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  requireTeacherOf(link, req.user);
  await req.db.run('UPDATE links SET sentence_enabled = ? WHERE id = ?', req.body.enabled ? 1 : 0, link.id);
  res.json({ ok: true, sentence_enabled: !!req.body.enabled });
});

routes.get('/spaces/:linkId/sentences/progress', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  if (!canUseSentences(link, req.user)) throw new HttpError(403, '선생님이 문장 연습을 열어 주어야 볼 수 있어요.');
  const rows = await req.db.all('SELECT sid, best, tries, updated_at FROM sentence_progress WHERE link_id = ?', link.id);
  res.json({ progress: Object.fromEntries(rows.map((r) => [r.sid, { best: Number(r.best), tries: Number(r.tries), at: r.updated_at }])) });
});

// 학생 연습 기록 (최고 점수만 남기고 횟수를 센다)
routes.post('/spaces/:linkId/sentences/progress', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  if (link.student_id !== req.user.id) return res.json({ ok: true, skipped: true });
  if (!Number(link.sentence_enabled)) throw new HttpError(403, '선생님이 문장 연습을 열어 주어야 해요.');
  const sid = str(req.body.id, 60);
  if (!ALL_SENTENCE_IDS.has(sid)) throw new HttpError(400, '없는 문장이에요.');
  const score = Math.max(0, Math.min(100, Math.round(Number(req.body.score) || 0)));
  await req.db.run(
    `INSERT INTO sentence_progress (link_id, sid, best, tries) VALUES (?, ?, ?, 1)
     ON CONFLICT (link_id, sid) DO UPDATE SET best = CASE WHEN excluded.best > sentence_progress.best THEN excluded.best ELSE sentence_progress.best END,
       tries = sentence_progress.tries + 1, updated_at = CURRENT_TIMESTAMP`,
    link.id, sid, score,
  );
  res.json({ ok: true });
});

// AI 피드백: 목표 문장과 학생이 말한 내용(받아 적은 글)을 비교해서 한국어로 알려 준다.
routes.post('/spaces/:linkId/sentences/feedback', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  if (!canUseSentences(link, req.user)) throw new HttpError(403, '선생님이 문장 연습을 열어 주어야 해요.');
  const s = findSentence(str(req.body.id, 60));
  if (!s) throw new HttpError(400, '없는 문장이에요.');
  const heard = str(req.body.heard, 2000).trim();
  if (!heard) throw new HttpError(400, '말한 내용이 없어요.');
  await useQuota(req.db, req.user, 'sentence');
  const feedback = await sentenceFeedback({
    target: s.en, ko: s.ko, level: s.level, heard,
    mode: req.body.mode === 'ko' ? 'ko' : 'repeat',
    topic: s.group.title,
  });
  res.json({ feedback });
});

// ---------- 모의고사 ----------
// 문제는 클라이언트가 기출 은행(shared/bank.js)에서 뽑는다. 서버는 열림 여부와 응시 기록만 관리한다.
routes.put('/spaces/:linkId/mock', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  requireTeacherOf(link, req.user);
  await req.db.run('UPDATE links SET mock_enabled = ? WHERE id = ?', req.body.enabled ? 1 : 0, link.id);
  res.json({ ok: true, mock_enabled: !!req.body.enabled });
});

routes.get('/spaces/:linkId/mock/attempts', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  const rows = await req.db.all('SELECT * FROM mock_attempts WHERE link_id = ? ORDER BY id DESC LIMIT 50', link.id);
  res.json({ attempts: rows.map((r) => ({ id: r.id, created_at: r.created_at, ...JSON.parse(r.data) })) });
});

routes.post('/spaces/:linkId/mock/attempts', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  if (link.student_id !== req.user.id) throw new HttpError(403, '학생만 응시 기록을 저장할 수 있습니다.');
  if (!Number(link.mock_enabled)) throw new HttpError(403, '선생님이 모의고사를 열어 주어야 응시할 수 있어요.');
  const b = req.body || {};
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map((it) => ({
    t: str(it?.t, 20),
    q: str(it?.q, 2000),
    topic: str(it?.topic, 100),
    answer: str(it?.answer, 8000),
    sec: Math.max(0, Math.min(3600, Number(it?.sec) || 0)),
  }));
  if (!items.length) throw new HttpError(400, '응시 내용이 비어 있습니다.');
  const data = {
    level: Math.max(1, Math.min(6, Number(b.level) || 3)),
    mode: b.mode === 'practice' ? 'practice' : 'real',
    used: Math.max(0, Math.min(7200, Number(b.used) || 0)),
    grade: str(b.grade, 10),
    items,
  };
  const row = await req.db.get('INSERT INTO mock_attempts (link_id, data) VALUES (?, ?) RETURNING id, created_at', link.id, JSON.stringify(data));
  res.json({ id: row.id, created_at: row.created_at });
});

routes.delete('/mock/attempts/:id', auth, async (req, res) => {
  const row = await req.db.get('SELECT * FROM mock_attempts WHERE id = ?', Number(req.params.id) || 0);
  if (!row) throw new HttpError(404, '기록을 찾을 수 없습니다.');
  const link = await getSpace(req.db, row.link_id, req.user);
  requireTeacherOf(link, req.user);
  await req.db.run('DELETE FROM mock_attempts WHERE id = ?', row.id);
  res.json({ ok: true });
});

// ---------- AI (OpenAI, 선택) ----------
// 하루 사용량 제한 (비용 보호). 환경 변수로 바꿀 수 있다.
const LIMITS = {
  stt: Number(process.env.AI_LIMIT_STT) || 300,
  grade: Number(process.env.AI_LIMIT_GRADE) || 15,
  check: Number(process.env.AI_LIMIT_CHECK) || 200,
  sentence: Number(process.env.AI_LIMIT_SENTENCE) || 300,
};
async function useQuota(db, user, kind) {
  const day = new Date().toISOString().slice(0, 10);
  const row = await db.get(
    `INSERT INTO ai_usage (user_id, day, kind, count) VALUES (?, ?, ?, 1)
     ON CONFLICT (user_id, day, kind) DO UPDATE SET count = ai_usage.count + 1 RETURNING count`,
    user.id, day, kind,
  );
  if (Number(row.count) > LIMITS[kind]) {
    const label = { stt: 'AI 받아 적기', grade: 'AI 채점', check: 'AI 문법 검사', sentence: 'AI 문장 피드백' }[kind];
    throw new HttpError(429, `오늘 ${label} 사용 횟수(${LIMITS[kind]}회)를 다 썼어요. 내일 다시 이용해 주세요.`);
  }
}

routes.get('/ai/status', async (_req, res) => {
  const on = aiEnabled();
  res.json({ chat: on, stt: on });
});

// 녹음 파일(오디오 바이트 그대로)을 받아 영어로 받아 적는다. ?hint= 스크립트(한국어 이름 철자 힌트용)
routes.post('/ai/transcribe', express.raw({ type: () => true, limit: '4mb' }), auth, async (req, res) => {
  const buf = Buffer.isBuffer(req.body) ? req.body : null;
  if (!buf || buf.length < 1000) throw new HttpError(400, '녹음된 소리가 너무 짧아요. 다시 말해 주세요.');
  await useQuota(req.db, req.user, 'stt');
  const hintSrc = str(req.query.hint, 4000);
  const names = [...new Set(hintSrc.split(/\s+/).filter(isKoreanWord).map((w) => w.replace(/[^A-Za-z'’-]/g, '')).filter(Boolean))].slice(0, 30);
  const text = await transcribe(buf, String(req.headers['content-type'] || 'audio/webm'), names.join(', '));
  res.json({ text });
});

// 모의고사 AI 채점. attemptId 가 있으면 저장된 응시 기록을 채점해서 결과도 함께 저장한다.
// 강사 미리보기(기록 없음)는 items 를 직접 보낸다.
routes.post('/spaces/:linkId/mock/grade', auth, async (req, res) => {
  const link = await getSpace(req.db, req.params.linkId, req.user);
  let items, level, attempt = null;
  if (req.body.attemptId) {
    attempt = await req.db.get('SELECT * FROM mock_attempts WHERE id = ? AND link_id = ?', Number(req.body.attemptId) || 0, link.id);
    if (!attempt) throw new HttpError(404, '응시 기록을 찾을 수 없습니다.');
    const data = JSON.parse(attempt.data);
    // 강사는 예전 형식으로 채점된 기록을 새 평가표로 다시 채점할 수 있다.
    const regrade = req.body.regrade && link.teacher_id === req.user.id;
    if (data.ai && !regrade) return res.json({ ai: data.ai });
    items = data.items;
    level = data.level;
  } else {
    requireTeacherOf(link, req.user);
    items = (Array.isArray(req.body.items) ? req.body.items : []).slice(0, 20).map((it) => ({ t: str(it?.t, 20), q: str(it?.q, 2000), answer: str(it?.answer, 8000), sec: Math.max(0, Math.min(3600, Number(it?.sec) || 0)) }));
    level = Math.max(1, Math.min(6, Number(req.body.level) || 3));
  }
  if (!items?.length) throw new HttpError(400, '채점할 답변이 없습니다.');
  await useQuota(req.db, req.user, 'grade');
  const ai = await gradeMock({ items, level });
  if (attempt) {
    const data = JSON.parse(attempt.data);
    await req.db.run('UPDATE mock_attempts SET data = ? WHERE id = ?', JSON.stringify({ ...data, ai }), attempt.id);
  }
  res.json({ ai });
});

// 강사: 스크립트 문법 검사 + 예상 등급
routes.post('/questions/:id/check', auth, async (req, res) => {
  const { q, link } = await getQuestion(req.db, req.params.id, req.user);
  requireTeacherOf(link, req.user);
  const script = typeof req.body.script === 'string' ? str(req.body.script) : q.script;
  if (!script.trim()) throw new HttpError(400, '검사할 스크립트가 없어요.');
  await useQuota(req.db, req.user, 'check');
  const result = await checkScript({ question: q.text, qtype: q.qtype, script });
  // 저장된 스크립트를 검사한 경우에만 예상 등급을 문제에 기록한다.
  let question = q;
  if (script === q.script) {
    question = await req.db.get('UPDATE questions SET ai_grade = ? WHERE id = ? RETURNING *', result.grade, q.id);
  }
  res.json({ ...result, question });
});

// ---------- 번역 ----------
routes.post('/translate', auth, async (req, res) => {
  const sentences = Array.isArray(req.body.sentences) ? req.body.sentences.map((s) => str(s, 1000)) : [];
  res.json(await translateSentences(sentences));
});

routes.put('/translate', auth, teacherOnly, async (req, res) => {
  const source = str(req.body.source, 1000).trim();
  const target = str(req.body.target, 2000).trim();
  if (!source || !target) throw new HttpError(400, '번역 내용을 입력하세요.');
  await saveTranslation(source, target);
  res.json({ ok: true });
});

// ---------- 관리자 ----------
routes.get('/admin/users', auth, adminOnly, async (req, res) => {
  const [users, links] = await Promise.all([
    req.db.all('SELECT id, role, username, name, approved, created_at FROM users WHERE is_admin = 0 ORDER BY created_at DESC, id DESC'),
    req.db.all(`SELECT l.id, l.teacher_id, l.student_id, l.status, l.created_at, l.accepted_at, ${linkCounts('l', false)},
      ${COUNT('SELECT COUNT(*) FROM mock_attempts m WHERE m.link_id = l.id')} AS mock_count
      FROM links l WHERE l.status <> 'rejected'`),
  ]);
  const byId = new Map(users.map((u) => [u.id, u]));
  const teachers = users.filter((u) => u.role === 'teacher').map((t) => ({
    ...t,
    approved: !!Number(t.approved),
    students: links.filter((l) => l.teacher_id === t.id && byId.has(l.student_id)).map((l) => {
      const s = byId.get(l.student_id);
      return { id: s.id, username: s.username, name: s.name, link: l };
    }),
  }));
  const students = users.filter((u) => u.role === 'student').map((s) => ({
    ...s,
    teachers: links.filter((l) => l.student_id === s.id && byId.has(l.teacher_id)).map((l) => {
      const t = byId.get(l.teacher_id);
      return { id: t.id, name: t.name, username: t.username, status: l.status };
    }),
  }));
  res.json({ teachers, students });
});

routes.post('/admin/users/:id/approve', auth, adminOnly, async (req, res) => {
  const u = await req.db.get("UPDATE users SET approved = 1 WHERE id = ? AND role = 'teacher' AND is_admin = 0 RETURNING id", Number(req.params.id) || 0);
  if (!u) throw new HttpError(404, '강사 계정을 찾을 수 없습니다.');
  res.json({ ok: true });
});

// 계정 삭제: 연결된 학생 공간·스크립트·응시 기록도 함께 지워진다.
routes.delete('/admin/users/:id', auth, adminOnly, async (req, res) => {
  const u = await req.db.get('SELECT * FROM users WHERE id = ?', Number(req.params.id) || 0);
  if (!u) throw new HttpError(404, '계정을 찾을 수 없습니다.');
  if (Number(u.is_admin)) throw new HttpError(400, '관리자 계정은 삭제할 수 없습니다.');
  await req.db.tx(async (q) => {
    await q.run('DELETE FROM ai_usage WHERE user_id = ?', u.id);
    await q.run('DELETE FROM users WHERE id = ?', u.id);
  });
  res.json({ ok: true });
});

routes.get('/health', async (req, res) => {
  const t = Date.now();
  await req.db.get('SELECT 1 AS x');
  res.json({ ok: true, db: req.db.kind, dbRegion: DB_REGION || undefined, fnRegion: process.env.VERCEL_REGION || undefined, dbPingMs: Date.now() - t });
});

app.use('/api', routes);
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));

// ---------- 프론트엔드 (자체 서버로 실행할 때만; Vercel 은 정적 파일을 따로 서빙) ----------
const dist = path.resolve(__dirname, '../dist');
if (!process.env.VERCEL && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status === 500 ? '서버 오류가 발생했습니다.' : err.message });
});

export default app;
