// OpenAI 연동 (선택). Vercel 환경 변수에 OPENAI_API_KEY 를 넣으면 켜진다.
//  - 채점·문법 검사: Chat Completions (JSON 응답)
//  - 음성 받아 적기: Audio Transcriptions (Whisper)
// 키는 서버에서만 쓰고 브라우저에는 절대 보내지 않는다.

// 붙여 넣을 때 딸려 온 공백·줄바꿈·따옴표·'Bearer ' 는 떼어 낸다.
const clean = (v) => String(v || '').trim().replace(/^['"]|['"]$/g, '').replace(/^Bearer\s+/i, '').trim();

// 아벤어학원 레벨테스트 사이트의 AI 를 빌려 쓰기 (권장, OpenAI 키 필요 없음)
//   AI_PROXY_URL = 레벨테스트 사이트 주소 (예: https://xxx.vercel.app)
//   AI_PROXY_KEY = 그 사이트 PARTNER_API_KEYS 에 등록한 이 사이트용 키
const PROXY_URL = () => clean(process.env.AI_PROXY_URL).replace(/\/+$/, '');
const PROXY_KEY = () => clean(process.env.AI_PROXY_KEY);
const useProxy = () => !!(PROXY_URL() && PROXY_KEY());

const KEY = () => (useProxy() ? PROXY_KEY() : clean(process.env.OPENAI_API_KEY || process.env.OPEN_AI_KEY || process.env.OPENAI_KEY));
const BASE = () => {
  if (useProxy()) return /\/v1$/.test(PROXY_URL()) ? PROXY_URL() : `${PROXY_URL()}/api/partner/v1`;
  return (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
};
const CHAT_MODEL = () => process.env.OPENAI_MODEL || 'gpt-4.1-mini';
// 레벨테스트 사이트를 쓰면 더 정확한 gpt-4o-transcribe 를 먼저 쓰고, 실패하면 그쪽에서 whisper-1 로 다시 한다.
const STT_MODEL = () => process.env.OPENAI_STT_MODEL || (useProxy() ? 'gpt-4o-transcribe' : 'whisper-1');

// AI 기능 켜기:
//  - AI_PROXY_URL + AI_PROXY_KEY 가 있으면 자동으로 켜진다 (AI_ENABLED=0 이면 끔)
//  - OpenAI 를 직접 쓸 때는 AI_ENABLED=1 과 OPENAI_API_KEY 를 함께 설정한다.
// 꺼져 있으면 AI 버튼이 나타나지 않고 기존 방식(브라우저 음성 인식, 답변 길이 참고 등급)을 쓴다.
export const aiEnabled = () => {
  if (process.env.AI_ENABLED === '0') return false;
  if (useProxy()) return true;
  return process.env.AI_ENABLED === '1' && !!KEY();
};

export class AiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function openai(path, init) {
  if (!aiEnabled()) throw new AiError(503, 'AI 기능이 꺼져 있어요.');
  let res;
  try {
    res = await fetch(`${BASE()}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${KEY()}`, ...(init.headers || {}) },
      signal: AbortSignal.timeout(55000),
    });
  } catch (e) {
    throw new AiError(502, `AI 서버에 연결하지 못했어요. (${e.name === 'TimeoutError' ? '시간 초과' : e.message})`);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    if (res.status === 401) {
      throw new AiError(502, useProxy()
        ? `AI_PROXY_KEY 가 레벨테스트 사이트에 등록된 키와 달라요. 두 사이트의 환경 변수를 확인해 주세요. (${msg.slice(0, 200)})`
        : `OpenAI 키가 올바르지 않아요. Vercel 의 OPENAI_API_KEY 를 확인해 주세요. (OpenAI: ${msg.slice(0, 200)})`);
    }
    if (res.status === 429) throw new AiError(429, useProxy() ? 'AI 사용량이 많아 잠시 막혔어요. 잠시 뒤 다시 해 주세요.' : 'OpenAI 사용 한도에 걸렸어요. 잠시 뒤 다시 하거나 OpenAI 결제/한도를 확인해 주세요.');
    if (res.status === 404 || /model/i.test(msg)) throw new AiError(502, `AI 모델을 쓸 수 없어요: ${msg} (OPENAI_MODEL 환경 변수로 바꿀 수 있어요)`);
    throw new AiError(502, `AI 요청 실패: ${msg}`);
  }
  return data;
}

async function chatJson(system, user, { maxTokens = 4000, temperature = 0.3 } = {}) {
  const data = await openai('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: CHAT_MODEL(),
      temperature,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  const text = data?.choices?.[0]?.message?.content || '';
  try {
    return JSON.parse(text);
  } catch {
    throw new AiError(502, 'AI 응답을 읽지 못했어요. 다시 시도해 주세요.');
  }
}

export const GRADES = ['NL', 'NM', 'NH', 'IL', 'IM1', 'IM2', 'IM3', 'IH', 'AL'];
const grade = (g) => (GRADES.includes(String(g).toUpperCase()) ? String(g).toUpperCase() : null);
const s = (v, max = 4000) => (typeof v === 'string' ? v.slice(0, max) : '');
const arr = (v, max = 8) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, max).map((x) => x.slice(0, 600)) : []);

const TYPE_EN = {
  intro: 'self-introduction', describe: 'description', routine: 'routine', experience: 'past experience', compare: 'comparison (past vs present)',
  issue: 'social issue / opinion', rp_ask: 'role-play: ask questions', rp_solve: 'role-play: solve a problem', rp_exp: 'role-play: related past experience',
  ask_ava: 'ask the interviewer questions', etc: 'other',
};

// ---------- 모의고사 채점 (평가표) ----------
export const ERROR_TYPES = ['tense', 'sv', 'plural', 'prep', 'article'];
const SKILLS = ['fluency', 'grammar', 'vocabulary', 'coherence'];

// 9단계 점수: NL=1 … AL=9 (소수점 가능)
const LEVEL_SCALE = `1 = NL  no real speech, a few isolated words
2 = NM  isolated words and memorized formulas only
3 = NH  mostly memorized phrases, cannot build own sentences reliably
4 = IL  a few short simple sentences, frequent breakdowns, very little information
5 = IM1 simple sentences on familiar topics, little detail, many basic errors, mostly "I like / I go"
6 = IM2 several simple sentences with some detail and basic connectors (and, but, because, so);
        errors are frequent, past tense inconsistent, reads like a list rather than a story
7 = IM3 strings of connected sentences approaching a paragraph, describes and narrates with detail,
        some complex sentences (when, which, if), past tense mostly controlled, errors do not block meaning
8 = IH  paragraph-length and organised (intro → details → wrap-up), narrates a specific past experience
        with time frames mostly controlled, varied connectors and vocabulary, handles comparisons
9 = AL  fully organised extended paragraphs, consistent past/present/future control, precise and idiomatic
        vocabulary, natural fluent delivery, very few errors`;

const TEXT_TYPES = ['none', 'isolated_words', 'phrases', 'simple_sentences', 'connected_sentences', 'paragraph', 'extended_paragraphs'];
// 말한 방식에 따른 최대 점수 (단어만 나열했는데 IM 이 나오지 않도록)
const TEXT_TYPE_MAX = { none: 1.4, isolated_words: 2.4, phrases: 3.4, simple_sentences: 6.4, connected_sentences: 8.4 };
// 질문에 짧게 답하는 게 자연스러운 유형 (질문하기 롤플레이)
const SHORT_TYPES = new Set(['rp_ask', 'ask_ava']);

const wordsOf = (text) => (String(text || '').match(/[A-Za-z']+/g) || []).length;
const clampNum = (v, lo, hi) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
};

/** 단어 수 상한 (질문하기 유형은 조금 완화) */
function wordCap(words, type) {
  const f = SHORT_TYPES.has(type) ? 0.7 : 1;
  if (words === 0) return 1;
  if (words < 10 * f) return 3.4;
  if (words < 20 * f) return 4.4;
  if (words < 35 * f) return 5.4;
  if (words < 50 * f) return 6.4;
  if (words < 70 * f) return 7.4;
  return 9;
}

/** AI 영역 점수 + 종합 판단 → 문항 점수 (상한 적용) */
export function itemScore(ai, { words, type }) {
  if (words === 0) return { score: 1, cap: '답변 없음' };
  const r = ai?.rubric || {};
  const rub = Object.fromEntries(['task', 'discourse', 'accuracy', 'vocabulary', 'fluency'].map((k) => [k, clampNum(r[k], 1, 9)]));
  const weighted = rub.task * 0.2 + rub.discourse * 0.3 + rub.accuracy * 0.2 + rub.vocabulary * 0.15 + rub.fluency * 0.15;
  const holistic = GRADES.includes(ai?.level) ? GRADES.indexOf(ai.level) + 1 : weighted;
  let score = weighted * 0.6 + holistic * 0.4;
  const caps = [];
  const cap = (max, why) => {
    if (score > max) { score = max; caps.push(why); }
  };
  cap(wordCap(words, type), `${words}단어`);
  if (TEXT_TYPE_MAX[ai?.textType] != null) cap(TEXT_TYPE_MAX[ai.textType], '문장을 이어 말하지 못함');
  if (ai?.onTopic === 'no') cap(4.4, '질문과 관계없는 답변');
  else if (ai?.onTopic === 'partly') cap(7.4, '질문의 일부만 답함');
  return { score: Math.round(score * 10) / 10, rubric: rub, cap: caps.join(', ') };
}

const toGrade = (score) => GRADES[Math.min(GRADES.length - 1, Math.max(0, Math.round(score) - 1))];

/** 문항 점수 → 종합 점수. 자기소개(Q1)는 비중이 작다. */
export function overallScore(items) {
  let sum = 0, weight = 0;
  items.forEach((it, k) => {
    const w = k === 0 && it.type === 'intro' ? 0.3 : 1;
    sum += it.score * w;
    weight += w;
  });
  const avg = weight ? sum / weight : 1;
  // 빈 답변이 많으면 등급을 크게 낮춘다
  const empty = items.filter((it) => it.words === 0).length;
  let score = avg;
  if (empty * 2 >= items.length) score = Math.min(score, 3.4);
  else if (empty * 3 >= items.length) score = Math.min(score, 4.4);
  return Math.round(score * 10) / 10;
}

export async function gradeMock({ items }) {
  const metrics = items.map((it) => {
    const words = wordsOf(it.answer);
    const wpm = it.sec > 5 && words ? Math.round((words / it.sec) * 60) : null;
    return { words, wpm };
  });

  // 응시자가 고른 난이도(자기 평가)는 일부러 알려주지 않는다: 그 등급 쪽으로 점수가 쏠리기 때문.
  const system = `You are a certified OPIc (ACTFL Oral Proficiency Interview by computer) rater for Korean learners of English.
Rate ONLY what the test taker actually said. Use the FULL scale: weak answers must get NH/IL/IM1, strong answers IH/AL.
Do NOT default to the middle (IM2). Answers of clearly different quality must get clearly different scores.

SCALE (rubric scores use these numbers; decimals like 6.4 are encouraged):
${LEVEL_SCALE}

RUBRIC for every answer:
- task: answers exactly what was asked, every part, in the right way for the question type (past experience must be narrated in the past). Off-topic or memorized template that does not fit = low.
- discourse: text type and organisation (words → phrases → sentences → connected sentences → paragraph).
- accuracy: grammar and tense control, errors relative to length.
- vocabulary: range and precision; repeating basic words = low.
- fluency: flow, fillers, repetitions and self-corrections visible in the transcript, words per minute if given (under ~60 is slow, 100-150 natural).

Answers are speech-to-text transcripts or typed text: ignore punctuation, capitalization and obvious transcription glitches (especially romanized Korean names). Do not judge pronunciation.
Write the report like an official proficiency report: specific to THIS test taker, citing the topics they talked about, addressed to the test taker ("~해요" style).
Write all feedback in natural Korean, except "better" which must be natural spoken English.
Do NOT write any grade name (NH, IL, IM2, IH ...) inside the Korean feedback text: the final grade is calculated separately.`;

  const user = `${items.map((it, k) => {
    const m = metrics[k];
    return `Q${k + 1} [${TYPE_EN[it.t] || it.t}] ${it.q}
FACTS: ${m.words} words${it.sec ? `, spoke ${Math.round(it.sec)}s` : ''}${m.wpm ? `, ${m.wpm} words per minute` : ''}
ANSWER: ${(it.answer || '').trim() || '(no answer)'}`;
  }).join('\n\n')}

For EACH answer first write short evidence ("evidence"), then "textType", "onTopic", the five rubric scores and a holistic "level" for that answer alone.
Return ONLY this JSON (replace every <...>):
{"items":[{"n":<question number>,
   "evidence":"<English, 2-3 sentences: sentence types, tense control, errors, connectors, detail, relevance>",
   "textType":"<one of ${TEXT_TYPES.join(' | ')}>",
   "onTopic":"<yes | partly | no>",
   "rubric":{"task":<1-9>,"discourse":<1-9>,"accuracy":<1-9>,"vocabulary":<1-9>,"fluency":<1-9>},
   "level":"<one of ${GRADES.join(' | ')}>",
   "comment":"<1~2문장 피드백 (한국어)>",
   "better":"<an improved model answer in natural spoken English, 60-110 words, one step above this answer, building on what the test taker said (for no answer write a short model answer)>"}],
 "overall":["<현재 수준을 설명하는 1문장 (등급 이름 없이)>","<다음 등급으로 가려면 무엇에 집중할지 1문장>"],
 "summary":"<2~3문장 총평>",
 "strengths":["<강점 1문장>","<..>","<..>"],
 "improvements":["<약점 1문장>","<..>","<..>"],
 "competency":{
   "fluency":{"good":"<유창성에서 잘하는 점 1문장>","improve":"<유창성에서 부족한 점 1문장>"},
   "grammar":{"good":"<..>","improve":"<..>"},
   "vocabulary":{"good":"<..>","improve":"<..>"},
   "coherence":{"good":"<구성·연결에서 잘하는 점>","improve":"<..>"}},
 "errors":{"tense":"<시제 오류 분석 1~2문장 (실제 답변 속 틀린 표현 예시 → 고친 표현을 포함)>","sv":"<주어-동사 일치>","plural":"<복수형>","prep":"<전치사>","article":"<관사 (a / the / Ø)>"}}
"items" must have exactly ${items.length} entries in question order. "strengths" and "improvements" have exactly 3 entries each.
If an error type does not appear in the answers, say so briefly in that field.`;

  const r = await chatJson(system, user, { maxTokens: 10000, temperature: 0 });
  const aiItems = Array.isArray(r.items) ? r.items : [];
  if (!aiItems.length) throw new AiError(502, 'AI 채점 결과가 올바르지 않아요. 다시 시도해 주세요.');

  const scored = items.map((it, k) => {
    const ai = aiItems.find((x) => Number(x?.n) === k + 1) || aiItems[k] || {};
    const { score, rubric, cap } = itemScore(ai, { words: metrics[k].words, type: it.t });
    return { n: k + 1, ai, score, rubric, cap, words: metrics[k].words, type: it.t };
  });
  const total = overallScore(scored);
  const comp = r.competency && typeof r.competency === 'object' ? r.competency : {};
  const errs = r.errors && typeof r.errors === 'object' ? r.errors : {};
  return {
    grade: toGrade(total),
    score: total,
    overall: arr(r.overall, 3),
    summary: s(r.summary, 1500),
    strengths: arr(r.strengths, 4),
    improvements: arr(r.improvements, 4),
    competency: Object.fromEntries(SKILLS.map((k) => [k, { good: s(comp[k]?.good, 600), improve: s(comp[k]?.improve, 600) }])),
    errors: Object.fromEntries(ERROR_TYPES.map((k) => [k, s(errs[k], 600)])),
    items: scored.map((it) => ({
      n: it.n,
      // 기존 화면과 맞추기 위한 5점 만점 점수 (NL~NH=1, IL=2, IM1~IM2=3, IM3~IH=4, AL=5)
      score: it.score < 3.5 ? 1 : it.score < 4.5 ? 2 : it.score < 6.5 ? 3 : it.score < 8.5 ? 4 : 5,
      level: toGrade(it.score),
      points: it.score,
      rubric: it.rubric,
      cap: it.cap,
      comment: s(it.ai.comment, 800),
      better: s(it.ai.better, 1500),
    })),
    model: CHAT_MODEL(),
  };
}

// ---------- 스크립트 문법 검사 + 예상 등급 ----------
export async function checkScript({ question, qtype, script }) {
  const system = `You are an expert OPIc coach and English editor helping a Korean teacher polish model answer scripts that students will memorize.
Correct grammar, wrong word choice and unnatural phrasing with MINIMAL edits that keep the student's voice and content. Keep spoken, conversational style (contractions and fillers like "you know", "to be honest" are fine).
Keep romanized Korean names (Seoul, Hangang, tteokbokki, Chuseok...) as they are. Keep paragraph breaks exactly.
Then estimate the OPIc grade (NL, NM, NH, IL, IM1, IM2, IM3, IH, AL) a test taker would likely get if they delivered THIS script fluently for this question type.
Write explanations in natural Korean.`;
  const user = `Question type: ${TYPE_EN[qtype] || qtype}
Question: ${question}

SCRIPT:
${script}

Return ONLY this JSON:
{"grade":"<one of NL | NM | NH | IL | IM1 | IM2 | IM3 | IH | AL>","grade_reason":"이 등급으로 본 이유 2~3문장 (한국어)",
 "issues":[{"original":"exact substring copied from the script","fixed":"corrected text","type":"grammar|word|natural","reason":"짧은 설명 (한국어)"}],
 "corrected":"the full corrected script (same paragraphs)",
 "tips":["다음 등급으로 올리려면 ... (한국어)",".."]}
"original" must be copied EXACTLY from the script so it can be found and replaced. If there are no problems, return "issues": [] and the script unchanged as "corrected".`;
  const r = await chatJson(system, user, { maxTokens: 5000, temperature: 0 });
  const g = grade(r.grade);
  if (!g) throw new AiError(502, 'AI 검사 결과가 올바르지 않아요. 다시 시도해 주세요.');
  return {
    grade: g,
    grade_reason: s(r.grade_reason, 1500),
    issues: (Array.isArray(r.issues) ? r.issues : []).slice(0, 40).map((it) => ({
      original: s(it?.original, 800),
      fixed: s(it?.fixed, 800),
      type: ['grammar', 'word', 'natural'].includes(it?.type) ? it.type : 'grammar',
      reason: s(it?.reason, 500),
    })).filter((it) => it.original && it.original !== it.fixed),
    corrected: s(r.corrected, 20000) || script,
    tips: arr(r.tips, 6),
    model: CHAT_MODEL(),
  };
}

// ---------- 문장 연습 피드백 ----------
// target: 연습할 문장, heard: 학생이 말한 것을 받아 적은 글 (음성 인식이라 철자·구두점은 무시)
// mode: 'repeat' (문장을 보고/듣고 따라 말하기) | 'ko' (한국어만 보고 영어로 말하기)
export async function sentenceFeedback({ target, ko, level, heard, mode, topic }) {
  const system = `You are a friendly OPIc speaking coach for Korean learners of English.
The student practiced ONE sentence. Their speech was converted to text by speech recognition, so ignore punctuation, capitalization and obvious recognition glitches (especially romanized Korean names).
Words that differ from the target may mean unclear pronunciation, a missed word, or a grammar mistake: say which is most likely.
${mode === 'ko' ? 'The student only saw the Korean meaning and had to say it in English: accept any natural English sentence with the same meaning and similar level. Do NOT require the exact target wording.' : 'The student was trying to say the target sentence exactly.'}
Target level: ${level} (IL < IM1 < IM3 < IH). Be encouraging but honest and specific. Write in natural Korean (polite 해요체), except English examples.`;
  const user = `Topic / sentence type: ${topic}
Korean meaning: ${ko}
TARGET: ${target}
STUDENT SAID (speech-to-text): ${heard}

Return ONLY this JSON:
{"score": 0-100 (meaning·grammar·completeness; 100 = perfect),
 "summary": "한 줄 총평 (한국어)",
 "good": "잘한 점 한 문장 (한국어, 없으면 빈 문자열)",
 "fixes": [{"part": "학생이 말한 부분 (영어, 없으면 빠진 부분)", "fix": "고친 표현 (영어)", "why": "짧은 설명 (한국어): 발음 / 빠뜨림 / 문법 / 어순 중 무엇인지"}],
 "pronounce": [{"word": "발음을 확인할 단어 (영어)", "tip": "발음 요령 (한국어, 한글 발음 표기 가능)"}],
 "level_up": "같은 뜻을 한 단계 높은 등급으로 말한 영어 문장 (IH 면 비슷한 수준의 다른 표현)"}
"fixes" and "pronounce" may be empty arrays; at most 4 items each.`;
  const r = await chatJson(system, user, { maxTokens: 1200, temperature: 0.2 });
  const list = (v, keys) => (Array.isArray(v) ? v : []).slice(0, 4)
    .map((it) => Object.fromEntries(keys.map((k) => [k, s(it?.[k], 300)])))
    .filter((it) => it[keys[0]] || it[keys[1]]);
  return {
    score: Math.max(0, Math.min(100, Math.round(Number(r.score) || 0))),
    summary: s(r.summary, 400),
    good: s(r.good, 400),
    fixes: list(r.fixes, ['part', 'fix', 'why']),
    pronounce: list(r.pronounce, ['word', 'tip']),
    level_up: s(r.level_up, 400),
  };
}

// ---------- 음성 받아 적기 ----------
// hint: 철자를 알려 줄 단어들 (스크립트 속 한국어 이름 등). 전체 스크립트는 넣지 않는다:
// 넣으면 학생이 빠뜨린 말까지 스크립트대로 받아 적어 버릴 수 있다.
export async function transcribe(buffer, mime, hint = '') {
  const ext = /mp4|m4a|aac/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : /wav/.test(mime) ? 'wav' : /mpeg|mp3/.test(mime) ? 'mp3' : 'webm';
  const form = new FormData();
  form.append('file', new Blob([buffer], { type: mime || 'audio/webm' }), `speech.${ext}`);
  form.append('model', STT_MODEL());
  form.append('language', 'en');
  form.append('response_format', 'json');
  const prompt = `A Korean student answering an English speaking test question.${hint ? ` Names that may appear: ${hint}.` : ''}`;
  form.append('prompt', prompt.slice(0, 800));
  const data = await openai('/audio/transcriptions', { method: 'POST', body: form });
  return s(data?.text, 20000).trim();
}
