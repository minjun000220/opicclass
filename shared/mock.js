// 모의고사 문제 뽑기. 강사가 준 기출 은행(bank.js)에서만 고른다.
// 실제 OPIc 순서: 1 자기소개 → 2~4, 5~7 설문 주제 콤보 → (난이도 재조정) → 8~10 돌발/설문 콤보
//                → 11~13 롤플레이(질문하기·문제 해결·관련 경험) → 14~15 난이도별 (비교·이슈 / 면접관에게 질문)
import { PRESET_TOPICS, PAST_SURVEY_KEYS, getTopicTemplate } from './bank.js';
import { MULTI_PART_IDS } from './survey.js';

export const MOCK_TOTAL = 15;
// 실제 OPIc: Self Assessment 1~2 를 고르면 12문항이고, 과거 경험·비교·이슈·롤플 문제 해결은 나오지 않는다.
export const isBasic = (level) => level <= 2;
export const examLength = (level) => (isBasic(level) ? 12 : 15);
export const MOCK_SECONDS = 40 * 60;

export const MOCK_TYPE_LABEL = {
  intro: '자기소개', describe: '묘사', routine: '루틴', experience: '경험', compare: '비교', issue: '이슈',
  rp_ask: '롤플 질문', rp_solve: '롤플 해결', rp_exp: '롤플 관련 경험', ask_ava: '면접관에게 질문',
};

const UNEXPECTED_KEYS = PRESET_TOPICS.filter((t) => t.category === '돌발').map((t) => t.key);
// 앞 문제를 이어받는 문제("above mentioned", "something similar")는 콤보에 단독으로 쓰지 않는다.
const DEPENDENT = /above[- ]mentioned|something similar|similar (?:occurred|situation|experience|problem)|experienced something similar/i;
// 면접관(Ava)에게 질문하는 유형
const ASK_AVA = /\b(ask me|about me\b|I also|I have|I live|I like|I enjoy|I would like to know more)\b/i;

const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);

function topic(key) {
  const t = getTopicTemplate(key);
  return t && { key, title: t.title, qs: t.questions };
}

// 최근에 나온 문제와 이번 시험에 이미 나온 문제는 되도록 피한다.
function chooser(used, recent) {
  return (list) => {
    const fresh = list.filter((q) => !used.has(q.text));
    if (!fresh.length) return null;
    const unseen = fresh.filter((q) => !recent.has(q.text));
    const pool = unseen.length ? unseen : fresh;
    const q = pool[rand(pool.length)];
    used.add(q.text);
    return q;
  };
}

function comboCandidates(t) {
  const rpExp = new Set();
  t.qs.forEach((q, i) => { if (q.qtype === 'rp_solve' && t.qs[i + 1]) rpExp.add(t.qs[i + 1].text); });
  const ok = t.qs.filter((q) => !rpExp.has(q.text) && !DEPENDENT.test(q.text));
  const by = (type) => ok.filter((q) => q.qtype === type);
  return { D: by('describe'), R: by('routine'), E: by('experience'), C: by('compare') };
}

function canCombo(t, used) {
  const c = comboCandidates(t);
  const n = [...c.D, ...c.R, ...c.E, ...c.C].filter((q) => !used.has(q.text)).length;
  return n >= 3 && (c.E.length || c.R.length) && (c.D.length || c.R.length);
}

// 한 주제에서 3문제: 묘사(없으면 루틴) → 루틴/비교 → 경험
function combo(t, level, pick) {
  const c = comboCandidates(t);
  const first = pick(c.D) || pick(c.R) || pick(c.E);
  const secondPools = level >= 5 && Math.random() < 0.5 ? [c.C, c.R, c.D, c.E] : [c.R, c.D, c.C, c.E];
  let second = null;
  for (const p of secondPools) if ((second = pick(p))) break;
  const third = pick(c.E) || pick(c.C) || pick(c.R) || pick(c.D);
  return [first, second, third].filter(Boolean).map((q) => ({ t: q.qtype, q: q.text, ko: q.ko, topic: t.title }));
}

// 레벨 1~2: 한 주제에서 2문제 (묘사 → 루틴, 루틴이 없으면 묘사 하나 더)
function canBasic(t, used) {
  const c = comboCandidates(t);
  const d = c.D.filter((q) => !used.has(q.text)).length;
  const r = c.R.filter((q) => !used.has(q.text)).length;
  return d >= 1 && (r >= 1 || d >= 2);
}
function basicCombo(t, pick) {
  const c = comboCandidates(t);
  return [pick(c.D), pick(c.R) || pick(c.D)].filter(Boolean).map((q) => ({ t: q.qtype, q: q.text, ko: q.ko, topic: t.title }));
}

function rpSets(t) {
  const sets = [];
  t.qs.forEach((q, i) => {
    if (q.qtype !== 'rp_solve') return;
    let ask = null;
    for (let j = i - 1; j >= 0; j--) if (t.qs[j].qtype === 'rp_ask') { ask = t.qs[j]; break; }
    if (!ask) return;
    const next = t.qs[i + 1];
    const exp = next && next.qtype === 'experience' ? next : null;
    sets.push({ ask, solve: q, exp });
  });
  return sets;
}

function surveyKeys(survey) {
  const picked = MULTI_PART_IDS.flatMap((p) => survey?.answers?.[p] || []).filter((id) => PAST_SURVEY_KEYS.includes(id));
  return [...new Set(picked)];
}

// 시험 시작: 1~7번
export function startMock({ survey, level, recent = [] }) {
  const used = new Set();
  const pick = chooser(used, new Set(recent));
  const fromSurvey = surveyKeys(survey);
  let pool = ['home', ...fromSurvey];
  const fallback = fromSurvey.length < 2;
  if (fallback) pool = [...pool, ...shuffle(PAST_SURVEY_KEYS.filter((k) => !pool.includes(k))).slice(0, 4)];
  const order = shuffle(pool).filter((k) => topic(k));

  const qs = [{ t: 'intro', q: "Let's start the interview now. Tell me a little bit about yourself.", ko: '자기소개', topic: '' }];
  const usedTopics = [];
  if (isBasic(level)) {
    // 2~7번: 주제 3개 × 2문제. 설문 주제가 모자라면 돌발 주제로 채운다.
    for (const k of [...order, ...shuffle(UNEXPECTED_KEYS)]) {
      if (usedTopics.length === 3) break;
      const t = topic(k);
      if (!t || !canBasic(t, used)) continue;
      qs.push(...basicCombo(t, pick));
      usedTopics.push(k);
    }
    return { qs, ctx: { pool: order, usedTopics, usedTexts: [...used], recent, fallback, basic: true } };
  }
  for (const k of order) {
    if (usedTopics.length === 2) break;
    const t = topic(k);
    if (!canCombo(t, used)) continue;
    qs.push(...combo(t, level, pick).slice(0, 3));
    usedTopics.push(k);
  }
  return { qs, ctx: { pool: order, usedTopics, usedTexts: [...used], recent, fallback } };
}

// 난이도 재조정 후: 8~15번
export function finishMock(ctx, level) {
  const used = new Set(ctx.usedTexts);
  const pick = chooser(used, new Set(ctx.recent));
  const usedTopics = [...ctx.usedTopics];
  const qs = [];
  const notUsed = (keys) => shuffle(keys.filter((k) => !usedTopics.includes(k)));
  if (ctx.basic) return finishBasic(ctx, used, pick, usedTopics, notUsed);

  // 8~10: 돌발 주제(레벨 3 이상은 주로 돌발) 또는 남은 설문 주제
  const preferUnexpected = level >= 3 ? Math.random() < 0.75 : Math.random() < 0.35;
  const third = preferUnexpected ? [...notUsed(UNEXPECTED_KEYS), ...notUsed(ctx.pool)] : [...notUsed(ctx.pool), ...notUsed(UNEXPECTED_KEYS)];
  for (const k of third) {
    const t = topic(k);
    if (t && canCombo(t, used)) { qs.push(...combo(t, level, pick).slice(0, 3)); usedTopics.push(k); break; }
  }

  // 11~13: 롤플레이 세트 (설문·돌발 주제 중 질문하기 + 문제 해결이 있는 곳)
  const rpKeys = [...notUsed(ctx.pool), ...notUsed(UNEXPECTED_KEYS), ...shuffle(usedTopics)];
  const sets = rpKeys.flatMap((k) => {
    const t = topic(k);
    return t ? rpSets(t).filter((s) => !used.has(s.ask.text) && !used.has(s.solve.text)).map((s) => ({ ...s, t })) : [];
  });
  // 앞쪽(아직 안 쓴 설문 주제)을 조금 더 자주 고른다.
  const rp = sets.length ? sets[Math.min(sets.length - 1, rand(Math.min(sets.length, 6)))] : null;
  if (rp) {
    [rp.ask, rp.solve].forEach((q) => used.add(q.text));
    qs.push({ t: 'rp_ask', q: rp.ask.text, ko: rp.ask.ko, topic: rp.t.title });
    qs.push({ t: 'rp_solve', q: rp.solve.text, ko: rp.solve.ko, topic: rp.t.title });
    const exp = rp.exp && !used.has(rp.exp.text) ? (used.add(rp.exp.text), rp.exp) : pick(comboCandidates(rp.t).E);
    if (exp) qs.push({ t: 'rp_exp', q: exp.text, ko: exp.ko, topic: rp.t.title });
    usedTopics.push(rp.t.key);
  }

  // 레벨 5~6: 14 비교, 15 사회적 이슈 / 레벨 3~4: 14 비교, 15(마지막) 면접관에게 질문하기
  const all = [...new Set([...ctx.pool, ...UNEXPECTED_KEYS])].map(topic).filter(Boolean);
  const of = (type, list = all) => list.flatMap((t) => t.qs.filter((q) => q.qtype === type && !DEPENDENT.test(q.text)).map((q) => ({ ...q, topic: t.title })));
  const push = (q, t) => q && qs.push({ t, q: q.text, ko: q.ko, topic: q.topic });
  let last = null;
  if (level >= 5) {
    // 같은 주제의 비교 + 이슈를 우선
    const both = shuffle(all.filter((t) => of('compare', [t]).some((q) => !used.has(q.text)) && of('issue', [t]).some((q) => !used.has(q.text))));
    const preferred = both.filter((t) => !usedTopics.includes(t.key));
    const t = preferred[0] || both[0];
    push(pick(t ? of('compare', [t]) : of('compare')), 'compare');
    const issue = pick(t ? of('issue', [t]) : of('issue'));
    if (issue) last = { q: issue, t: 'issue' };
  } else {
    push(level >= 3 ? pick(of('compare')) : pick(of('describe').filter((q) => q.topic !== '자기소개')), level >= 3 ? 'compare' : 'describe');
    const ava = pick(of('rp_ask').filter((q) => ASK_AVA.test(q.text)));
    if (ava) last = { q: ava, t: 'ask_ava' };
  }

  // 혹시 모자라면 남은 설문/돌발 묘사·경험 문제로 채운다 (마지막 15번 자리는 비워 둔다).
  const filler = shuffle([...of('describe'), ...of('experience')].filter((q) => q.topic !== '자기소개'));
  while (qs.length < MOCK_TOTAL - 7 - (last ? 1 : 0)) {
    const q = pick(filler);
    if (!q) break;
    push(q, q.qtype);
  }
  if (last) push(last.q, last.t);
  return qs.slice(0, MOCK_TOTAL - 7);
}

// 레벨 1~2 (12문항): 8~9 돌발/설문 묘사·루틴 → 10 롤플 질문하기 → 11 묘사/루틴 → 12 면접관에게 질문
// 시작할 때 1~2 를 골랐으면 난이도를 올려도 12문항 형식은 그대로다.
function finishBasic(ctx, used, pick, usedTopics, notUsed) {
  const qs = [];
  for (const k of [...notUsed(UNEXPECTED_KEYS), ...notUsed(ctx.pool)]) {
    const t = topic(k);
    if (t && canBasic(t, used)) { qs.push(...basicCombo(t, pick)); usedTopics.push(k); break; }
  }
  const all = [...new Set([...ctx.pool, ...UNEXPECTED_KEYS])].map(topic).filter(Boolean);
  const of = (type) => all.flatMap((t) => t.qs.filter((q) => q.qtype === type && !DEPENDENT.test(q.text)).map((q) => ({ ...q, topic: t.title })));
  const push = (q, t) => q && qs.push({ t, q: q.text, ko: q.ko, topic: q.topic });
  const asks = of('rp_ask');
  push(pick(asks.filter((q) => !ASK_AVA.test(q.text))), 'rp_ask');
  const ava = pick(asks.filter((q) => ASK_AVA.test(q.text)));
  const rest = all.filter((t) => !usedTopics.includes(t.key));
  const last = rest.flatMap((t) => comboCandidates(t).D.concat(comboCandidates(t).R).map((q) => ({ ...q, topic: t.title })));
  // 11번: 묘사/루틴, 12번(마지막): 면접관에게 질문하기
  while (qs.length < (ava ? 4 : 5)) {
    const q = pick(last.length ? last : [...of('describe'), ...of('routine')]);
    if (!q) break;
    push(q, q.qtype);
  }
  push(ava, 'ask_ava');
  return qs.slice(0, 5);
}

// 답변 길이로 보는 간이 등급 (참고용)
export const GRADES = ['NL', 'NM', 'NH', 'IL', 'IM1', 'IM2', 'IM3', 'IH', 'AL'];
export function roughGrade(answers) {
  const words = answers.map((a) => (a.match(/[A-Za-z']+/g) || []).length);
  const avg = words.reduce((x, y) => x + y, 0) / Math.max(1, answers.length);
  const i = avg < 10 ? 0 : avg < 25 ? 1 : avg < 40 ? 2 : avg < 55 ? 3 : avg < 70 ? 4 : avg < 90 ? 5 : avg < 110 ? 6 : avg < 140 ? 7 : 8;
  return { grade: GRADES[i], avg: Math.round(avg), total: words.reduce((x, y) => x + y, 0), words };
}
