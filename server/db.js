// 데이터베이스 어댑터
//  - DATABASE_URL / POSTGRES_URL 이 있으면 Postgres (Vercel + Neon 등 배포용)
//  - 없으면 로컬 SQLite 파일 (개발/자체 서버용, Node 22.13+ 내장 node:sqlite)
// 쿼리는 ? 자리표시자로 작성하고, 두 DB 에서 모두 동작하는 SQL 만 사용한다.
//
// 사용법: await db.all(sql, ...params) / db.get / db.run, await tx(async (q) => ...)

import path from 'node:path';
import fs from 'node:fs';

export const DATABASE_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
// 접속 주소의 호스트에서 지역만 뽑는다 (예: ap-southeast-1). 비밀 정보는 노출하지 않는다.
export const DB_REGION = (DATABASE_URL.match(/@[^/]*?\.((?:[a-z]{2}-)?[a-z]+-[a-z]+-\d)\./) || [])[1] || '';
export const DATA_DIR = process.env.DATA_DIR || path.resolve('data');

const PG_SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('teacher','student')),
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (lower(username));

CREATE TABLE IF NOT EXISTS links (
  id SERIAL PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  accepted_at TIMESTAMPTZ,
  UNIQUE (teacher_id, student_id)
);

CREATE TABLE IF NOT EXISTS topics (
  id SERIAL PRIMARY KEY,
  link_id INTEGER NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 6),
  qtype TEXT NOT NULL DEFAULT 'etc',
  text TEXT NOT NULL,
  ko TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  script TEXT NOT NULL DEFAULT '',
  memo TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS surveys (
  link_id INTEGER PRIMARY KEY REFERENCES links(id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mock_attempts (
  id SERIAL PRIMARY KEY,
  link_id INTEGER NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mock_link ON mock_attempts(link_id);

CREATE TABLE IF NOT EXISTS practice_logs (
  id SERIAL PRIMARY KEY,
  link_id INTEGER NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  mode TEXT NOT NULL DEFAULT 'hidden',
  score INTEGER NOT NULL DEFAULT 0,
  missed INTEGER NOT NULL DEFAULT 0,
  unclear INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_practice_q ON practice_logs(question_id);
CREATE INDEX IF NOT EXISTS idx_practice_link ON practice_logs(link_id);

-- 문장 연습: 학생별 문장마다 최고 점수와 연습 횟수
CREATE TABLE IF NOT EXISTS sentence_progress (
  link_id INTEGER NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  sid TEXT NOT NULL,
  best INTEGER NOT NULL DEFAULT 0,
  tries INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (link_id, sid)
);

CREATE TABLE IF NOT EXISTS ai_usage (
  user_id INTEGER NOT NULL,
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, kind)
);

CREATE TABLE IF NOT EXISTS translations (
  source TEXT PRIMARY KEY,
  target TEXT NOT NULL,
  edited INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_topics_link ON topics(link_id);
CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic_id);
`;

// 기존 DB 에 나중에 추가된 컬럼
// visible: 학생에게 공개 여부 (기존 문제는 공개 상태로 유지)
// mock_enabled: 학생에게 모의고사 열어 주기 (기본 잠금)
const MIGRATIONS = [
  "ALTER TABLE questions ADD COLUMN ko TEXT NOT NULL DEFAULT ''",
  'ALTER TABLE questions ADD COLUMN visible INTEGER NOT NULL DEFAULT 1',
  'ALTER TABLE links ADD COLUMN mock_enabled INTEGER NOT NULL DEFAULT 0',
  "ALTER TABLE questions ADD COLUMN ai_grade TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE questions ADD COLUMN script_by TEXT NOT NULL DEFAULT ''",
  // is_admin: 최고 관리자. approved: 관리자 승인 여부 (기존 계정은 모두 승인된 상태로 둔다)
  'ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN approved INTEGER NOT NULL DEFAULT 1',
  // sentence_enabled: 학생에게 문장 연습 열어 주기 (기본 잠금)
  'ALTER TABLE links ADD COLUMN sentence_enabled INTEGER NOT NULL DEFAULT 0',
];

// SQLite 는 SERIAL/TIMESTAMPTZ 대신 아래로 바꿔서 같은 스키마를 쓴다.
const SQLITE_SCHEMA = PG_SCHEMA
  .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
  .replace(/TIMESTAMPTZ/g, 'TEXT');

function toPg(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function makePg() {
  const { default: pg } = await import('pg');
  const local = /localhost|127\.0\.0\.1/.test(DATABASE_URL);
  const pool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: local || /sslmode=disable/.test(DATABASE_URL) ? false : { rejectUnauthorized: false },
    max: 3,
  });
  const wrap = (client) => ({
    all: async (sql, ...p) => (await client.query(toPg(sql), p)).rows,
    get: async (sql, ...p) => (await client.query(toPg(sql), p)).rows[0],
    run: async (sql, ...p) => {
      const r = await client.query(toPg(sql), p);
      return { changes: r.rowCount };
    },
  });
  // 스키마 + 마이그레이션을 한 번에 보내 왕복 횟수를 줄인다 (콜드 스타트 단축).
  const migrations = MIGRATIONS.map((sql) => sql.replace('ADD COLUMN', 'ADD COLUMN IF NOT EXISTS')).join(';\n');
  await pool.query(`${PG_SCHEMA}\n${migrations};`);
  return {
    ...wrap(pool),
    kind: 'postgres',
    tx: async (fn) => {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const r = await fn(wrap(client));
        await client.query('COMMIT');
        return r;
      } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

async function makeSqlite() {
  const { DatabaseSync } = await import('node:sqlite');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const raw = new DatabaseSync(path.join(DATA_DIR, 'opicclass.db'));
  raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  raw.exec(SQLITE_SCHEMA);
  for (const sql of MIGRATIONS) {
    const [, table, col] = sql.match(/ALTER TABLE (\w+) ADD COLUMN (\w+)/);
    const cols = raw.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    if (!cols.includes(col)) raw.exec(sql);
  }
  const q = {
    all: async (sql, ...p) => raw.prepare(sql).all(...p),
    get: async (sql, ...p) => raw.prepare(sql).get(...p),
    run: async (sql, ...p) => ({ changes: Number(raw.prepare(sql).run(...p).changes) }),
  };
  return {
    ...q,
    kind: 'sqlite',
    tx: async (fn) => {
      raw.exec('BEGIN');
      try {
        const r = await fn(q);
        raw.exec('COMMIT');
        return r;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

// 같은 학생 공간에 이름이 같은 주제가 여러 개면 하나로 합친다.
// 남길 주제: 스크립트가 가장 많은 것(같으면 먼저 만든 것).
// 지울 주제에 스크립트/메모가 있으면 남길 주제로 옮겨서 작업이 사라지지 않게 한다.
export async function dedupeTopics(db) {
  const groups = await db.all('SELECT link_id, title FROM topics GROUP BY link_id, title HAVING COUNT(*) > 1');
  let removed = 0;
  for (const g of groups) {
    await db.tx(async (q) => {
      const topics = await q.all(
        `SELECT t.id, CAST((SELECT COUNT(*) FROM questions x WHERE x.topic_id = t.id AND trim(x.script) <> '') AS INTEGER) AS sc
         FROM topics t WHERE t.link_id = ? AND t.title = ? ORDER BY t.id`,
        g.link_id, g.title,
      );
      const keeper = topics.reduce((best, t) => (t.sc > best.sc ? t : best), topics[0]);
      for (const other of topics.filter((t) => t.id !== keeper.id)) {
        const qs = await q.all('SELECT * FROM questions WHERE topic_id = ?', other.id);
        for (const qq of qs) {
          if (!qq.script.trim() && !qq.memo.trim()) continue;
          const same = await q.get('SELECT * FROM questions WHERE topic_id = ? AND text = ?', keeper.id, qq.text);
          if (same && !same.script.trim() && !same.memo.trim()) {
            await q.run(
              'UPDATE questions SET script = ?, memo = ?, visible = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
              qq.script, qq.memo, Math.max(Number(same.visible), Number(qq.visible)), same.id,
            );
          } else {
            await q.run('UPDATE questions SET topic_id = ? WHERE id = ?', keeper.id, qq.id);
          }
        }
        await q.run('DELETE FROM topics WHERE id = ?', other.id);
        removed++;
      }
    });
  }
  if (removed) console.log(`중복 주제 ${removed}개를 정리했습니다.`);
  return removed;
}

let ready = null;
export function getDb() {
  if (!ready) {
    ready = (DATABASE_URL ? makePg() : makeSqlite())
      .then(async (db) => {
        await dedupeTopics(db).catch((e) => console.error('중복 주제 정리 실패:', e));
        return db;
      })
      .catch((e) => {
      ready = null; // 다음 요청에서 다시 시도
      throw e;
    });
  }
  return ready;
}
