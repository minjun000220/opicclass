import express from 'express';
import cookieParser from 'cookie-parser';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, tx, DATA_DIR } from './db.js';
import { translateSentences, saveTranslation } from './translate.js';
import { getTopicTemplate } from '../shared/bank.js';
import { QTYPE_IDS } from '../shared/qtypes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

// JWT 비밀키: 환경변수가 없으면 data 폴더에 한 번 만들어 저장한다.
function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const file = path.join(DATA_DIR, '.jwt_secret');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  const s = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, s, { mode: 0o600 });
  return s;
}
const SECRET = loadSecret();
const COOKIE = 'opic_token';

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// ---------- helpers ----------
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const publicUser = (u) => u && { id: u.id, role: u.role, username: u.username, name: u.name };

function setSession(res, user) {
  const token = jwt.sign({ uid: user.id }, SECRET, { expiresIn: '30d' });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIE !== '1',
    maxAge: 30 * 24 * 3600 * 1000,
  });
}

function auth(req, _res, next) {
  const token = req.cookies[COOKIE];
  if (!token) return next(new HttpError(401, '로그인이 필요합니다.'));
  try {
    const { uid } = jwt.verify(token, SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
    if (!user) throw new Error();
    req.user = user;
    next();
  } catch {
    next(new HttpError(401, '로그인이 만료되었습니다.'));
  }
}

const teacherOnly = (req, _res, next) =>
  req.user.role === 'teacher' ? next() : next(new HttpError(403, '강사만 할 수 있습니다.'));

// 사용자가 접근할 수 있는(수락된) 학생 공간인지 확인
function getSpace(linkId, user) {
  const link = db.prepare("SELECT * FROM links WHERE id = ? AND status = 'accepted'").get(Number(linkId));
  if (!link || (link.teacher_id !== user.id && link.student_id !== user.id)) {
    throw new HttpError(404, '학생 공간을 찾을 수 없습니다.');
  }
  return link;
}
function getTopic(topicId, user) {
  const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(Number(topicId));
  if (!topic) throw new HttpError(404, '주제를 찾을 수 없습니다.');
  const link = getSpace(topic.link_id, user);
  return { topic, link };
}
function getQuestion(qid, user) {
  const q = db.prepare('SELECT * FROM questions WHERE id = ?').get(Number(qid));
  if (!q) throw new HttpError(404, '문제를 찾을 수 없습니다.');
  const { topic, link } = getTopic(q.topic_id, user);
  return { q, topic, link };
}
const requireTeacherOf = (link, user) => {
  if (link.teacher_id !== user.id) throw new HttpError(403, '담당 강사만 수정할 수 있습니다.');
};

const str = (v, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const level = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 6) throw new HttpError(400, '레벨은 1~6 사이여야 합니다.');
  return n;
};
const qtype = (v) => (QTYPE_IDS.includes(v) ? v : 'etc');

// ---------- auth ----------
app.post('/api/auth/signup', wrap(async (req, res) => {
  const role = req.body.role === 'teacher' ? 'teacher' : 'student';
  const username = str(req.body.username, 40).trim();
  const name = str(req.body.name, 40).trim();
  const password = str(req.body.password, 200);
  if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username)) throw new HttpError(400, '아이디는 영문/숫자 3~30자로 입력하세요.');
  if (!name) throw new HttpError(400, '이름을 입력하세요.');
  if (password.length < 6) throw new HttpError(400, '비밀번호는 6자 이상이어야 합니다.');
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) throw new HttpError(409, '이미 사용 중인 아이디입니다.');
  const hash = await bcrypt.hash(password, 10);
  const r = db.prepare('INSERT INTO users (role, username, password_hash, name) VALUES (?, ?, ?, ?)').run(role, username, hash, name);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid);
  setSession(res, user);
  res.json({ user: publicUser(user) });
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(str(req.body.username, 40).trim());
  if (!user || !(await bcrypt.compare(str(req.body.password, 200), user.password_hash))) {
    throw new HttpError(401, '아이디 또는 비밀번호가 올바르지 않습니다.');
  }
  setSession(res, user);
  res.json({ user: publicUser(user) });
}));

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const token = req.cookies[COOKIE];
  if (!token) return res.json({ user: null });
  try {
    const { uid } = jwt.verify(token, SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(uid);
    res.json({ user: publicUser(user) || null });
  } catch {
    res.json({ user: null });
  }
});

// ---------- links (친구 요청) ----------
app.get('/api/links', auth, (req, res) => {
  const u = req.user;
  const rows =
    u.role === 'teacher'
      ? db.prepare(`
          SELECT l.*, s.name AS other_name, s.username AS other_username,
            (SELECT COUNT(*) FROM topics t WHERE t.link_id = l.id) AS topic_count,
            (SELECT COUNT(*) FROM questions q JOIN topics t ON q.topic_id = t.id WHERE t.link_id = l.id) AS question_count,
            (SELECT COUNT(*) FROM questions q JOIN topics t ON q.topic_id = t.id WHERE t.link_id = l.id AND trim(q.script) <> '') AS script_count
          FROM links l JOIN users s ON s.id = l.student_id
          WHERE l.teacher_id = ? AND l.status <> 'rejected'
          ORDER BY l.status = 'pending' DESC, s.name`).all(u.id)
      : db.prepare(`
          SELECT l.*, t.name AS other_name, t.username AS other_username,
            (SELECT COUNT(*) FROM topics tp WHERE tp.link_id = l.id) AS topic_count,
            (SELECT COUNT(*) FROM questions q JOIN topics tp ON q.topic_id = tp.id WHERE tp.link_id = l.id) AS question_count,
            (SELECT COUNT(*) FROM questions q JOIN topics tp ON q.topic_id = tp.id WHERE tp.link_id = l.id AND trim(q.script) <> '') AS script_count
          FROM links l JOIN users t ON t.id = l.teacher_id
          WHERE l.student_id = ?
          ORDER BY l.created_at DESC`).all(u.id);
  res.json({ links: rows });
});

app.post('/api/links', auth, (req, res) => {
  if (req.user.role !== 'student') throw new HttpError(403, '학생 계정만 강사에게 요청할 수 있습니다.');
  const teacher = db.prepare("SELECT * FROM users WHERE username = ? AND role = 'teacher'").get(str(req.body.teacherUsername, 40).trim());
  if (!teacher) throw new HttpError(404, '해당 아이디의 강사를 찾을 수 없습니다.');
  const existing = db.prepare('SELECT * FROM links WHERE teacher_id = ? AND student_id = ?').get(teacher.id, req.user.id);
  const message = str(req.body.message, 200);
  if (existing) {
    if (existing.status === 'accepted') throw new HttpError(409, '이미 연결된 강사입니다.');
    db.prepare("UPDATE links SET status = 'pending', message = ?, created_at = datetime('now') WHERE id = ?").run(message, existing.id);
  } else {
    db.prepare('INSERT INTO links (teacher_id, student_id, message) VALUES (?, ?, ?)').run(teacher.id, req.user.id, message);
  }
  res.json({ ok: true });
});

app.post('/api/links/:id/:action(accept|reject)', auth, teacherOnly, (req, res) => {
  const link = db.prepare('SELECT * FROM links WHERE id = ? AND teacher_id = ?').get(Number(req.params.id), req.user.id);
  if (!link) throw new HttpError(404, '요청을 찾을 수 없습니다.');
  if (req.params.action === 'accept') {
    db.prepare("UPDATE links SET status = 'accepted', accepted_at = datetime('now') WHERE id = ?").run(link.id);
  } else {
    db.prepare("UPDATE links SET status = 'rejected' WHERE id = ?").run(link.id);
  }
  res.json({ ok: true });
});

app.delete('/api/links/:id', auth, (req, res) => {
  const link = db.prepare('SELECT * FROM links WHERE id = ?').get(Number(req.params.id));
  if (!link || (link.teacher_id !== req.user.id && link.student_id !== req.user.id)) throw new HttpError(404, '연결을 찾을 수 없습니다.');
  db.prepare('DELETE FROM links WHERE id = ?').run(link.id);
  res.json({ ok: true });
});

// ---------- 학생 공간 ----------
function spaceSummary(link) {
  const teacher = db.prepare('SELECT * FROM users WHERE id = ?').get(link.teacher_id);
  const student = db.prepare('SELECT * FROM users WHERE id = ?').get(link.student_id);
  const topics = db.prepare(`
    SELECT t.*,
      (SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id) AS question_count,
      (SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id AND trim(q.script) <> '') AS script_count
    FROM topics t WHERE t.link_id = ? ORDER BY t.sort, t.id`).all(link.id);
  return { link: { id: link.id, created_at: link.created_at }, teacher: publicUser(teacher), student: publicUser(student), topics };
}

app.get('/api/spaces/:linkId', auth, (req, res) => {
  res.json(spaceSummary(getSpace(req.params.linkId, req.user)));
});

function insertTopic(linkId, { title, category, questions }) {
  const sort = db.prepare('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM topics WHERE link_id = ?').get(linkId).s;
  const r = db.prepare('INSERT INTO topics (link_id, title, category, sort) VALUES (?, ?, ?, ?)').run(linkId, title, category || '', sort);
  const ins = db.prepare('INSERT INTO questions (topic_id, level, qtype, text, sort) VALUES (?, ?, ?, ?, ?)');
  (questions || []).forEach(([lv, type, text], i) => ins.run(r.lastInsertRowid, lv, type, text, i));
  return Number(r.lastInsertRowid);
}

// 주제 만들기: 빈 주제 또는 문제 은행 템플릿(key)으로
app.post('/api/spaces/:linkId/topics', auth, (req, res) => {
  const link = getSpace(req.params.linkId, req.user);
  requireTeacherOf(link, req.user);
  const keys = Array.isArray(req.body.templateKeys) ? req.body.templateKeys : [];
  const ids = tx(() => {
    if (keys.length) {
      const existing = new Set(db.prepare('SELECT title FROM topics WHERE link_id = ?').all(link.id).map((t) => t.title));
      return keys
        .map(getTopicTemplate)
        .filter((t) => t && !existing.has(t.title))
        .map((t) => insertTopic(link.id, { ...t, questions: req.body.withQuestions === false ? [] : t.questions }));
    }
    const title = str(req.body.title, 60).trim();
    if (!title) throw new HttpError(400, '주제 이름을 입력하세요.');
    return [insertTopic(link.id, { title, category: str(req.body.category, 30) })];
  });
  res.json({ ids, ...spaceSummary(link) });
});

app.patch('/api/topics/:id', auth, (req, res) => {
  const { topic, link } = getTopic(req.params.id, req.user);
  requireTeacherOf(link, req.user);
  const title = str(req.body.title, 60).trim() || topic.title;
  const category = req.body.category !== undefined ? str(req.body.category, 30) : topic.category;
  db.prepare('UPDATE topics SET title = ?, category = ? WHERE id = ?').run(title, category, topic.id);
  res.json({ ok: true });
});

app.delete('/api/topics/:id', auth, (req, res) => {
  const { topic, link } = getTopic(req.params.id, req.user);
  requireTeacherOf(link, req.user);
  db.prepare('DELETE FROM topics WHERE id = ?').run(topic.id);
  res.json({ ok: true });
});

app.post('/api/spaces/:linkId/topics/reorder', auth, (req, res) => {
  const link = getSpace(req.params.linkId, req.user);
  requireTeacherOf(link, req.user);
  const ids = (req.body.ids || []).map(Number);
  const upd = db.prepare('UPDATE topics SET sort = ? WHERE id = ? AND link_id = ?');
  tx(() => ids.forEach((id, i) => upd.run(i, id, link.id)));
  res.json({ ok: true });
});

// ---------- 문제 / 스크립트 ----------
app.get('/api/topics/:id/questions', auth, (req, res) => {
  const { topic } = getTopic(req.params.id, req.user);
  const questions = db.prepare('SELECT * FROM questions WHERE topic_id = ? ORDER BY level, sort, id').all(topic.id);
  res.json({ topic, questions });
});

app.post('/api/topics/:id/questions', auth, (req, res) => {
  const { topic, link } = getTopic(req.params.id, req.user);
  requireTeacherOf(link, req.user);
  const text = str(req.body.text, 2000).trim();
  if (!text) throw new HttpError(400, '문제를 입력하세요.');
  const sort = db.prepare('SELECT COALESCE(MAX(sort), 0) + 1 AS s FROM questions WHERE topic_id = ?').get(topic.id).s;
  const r = db.prepare('INSERT INTO questions (topic_id, level, qtype, text, script, sort) VALUES (?, ?, ?, ?, ?, ?)')
    .run(topic.id, level(req.body.level), qtype(req.body.qtype), text, str(req.body.script), sort);
  res.json({ question: db.prepare('SELECT * FROM questions WHERE id = ?').get(r.lastInsertRowid) });
});

app.patch('/api/questions/:id', auth, (req, res) => {
  const { q, link } = getQuestion(req.params.id, req.user);
  requireTeacherOf(link, req.user);
  const b = req.body;
  db.prepare(`UPDATE questions SET level = ?, qtype = ?, text = ?, script = ?, memo = ?, updated_at = datetime('now') WHERE id = ?`).run(
    b.level !== undefined ? level(b.level) : q.level,
    b.qtype !== undefined ? qtype(b.qtype) : q.qtype,
    b.text !== undefined ? str(b.text, 2000).trim() || q.text : q.text,
    b.script !== undefined ? str(b.script) : q.script,
    b.memo !== undefined ? str(b.memo, 5000) : q.memo,
    q.id,
  );
  res.json({ question: db.prepare('SELECT * FROM questions WHERE id = ?').get(q.id) });
});

app.delete('/api/questions/:id', auth, (req, res) => {
  const { q, link } = getQuestion(req.params.id, req.user);
  requireTeacherOf(link, req.user);
  db.prepare('DELETE FROM questions WHERE id = ?').run(q.id);
  res.json({ ok: true });
});

// PDF 정리용: 공간 전체 스크립트
app.get('/api/spaces/:linkId/export', auth, (req, res) => {
  const link = getSpace(req.params.linkId, req.user);
  const summary = spaceSummary(link);
  const questions = db.prepare(`
    SELECT q.* FROM questions q JOIN topics t ON t.id = q.topic_id
    WHERE t.link_id = ? ORDER BY t.sort, t.id, q.level, q.sort, q.id`).all(link.id);
  res.json({ ...summary, questions });
});

// ---------- 설문 전략 ----------
app.get('/api/spaces/:linkId/survey', auth, (req, res) => {
  const link = getSpace(req.params.linkId, req.user);
  const row = db.prepare('SELECT * FROM surveys WHERE link_id = ?').get(link.id);
  res.json({ survey: row ? JSON.parse(row.data) : null, updated_at: row?.updated_at || null });
});

app.put('/api/spaces/:linkId/survey', auth, (req, res) => {
  const link = getSpace(req.params.linkId, req.user);
  const data = JSON.stringify(req.body.survey || {});
  if (data.length > 50000) throw new HttpError(400, '설문 데이터가 너무 큽니다.');
  db.prepare(`INSERT INTO surveys (link_id, data, updated_at) VALUES (?, ?, datetime('now'))
    ON CONFLICT(link_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).run(link.id, data);
  res.json({ ok: true });
});

// ---------- 번역 ----------
app.post('/api/translate', auth, wrap(async (req, res) => {
  const sentences = Array.isArray(req.body.sentences) ? req.body.sentences.map((s) => str(s, 1000)) : [];
  res.json(await translateSentences(sentences));
}));

app.put('/api/translate', auth, teacherOnly, (req, res) => {
  const source = str(req.body.source, 1000).trim();
  const target = str(req.body.target, 2000).trim();
  if (!source || !target) throw new HttpError(400, '번역 내용을 입력하세요.');
  saveTranslation(source, target);
  res.json({ ok: true });
});

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));

// ---------- 프론트엔드 ----------
const dist = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? '서버 오류가 발생했습니다.' : err.message });
});

app.listen(PORT, () => console.log(`OPIcIsGood server on http://localhost:${PORT}`));
