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

async function chatJson(system, user, { maxTokens = 4000 } = {}) {
  const data = await openai('/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: CHAT_MODEL(),
      temperature: 0.3,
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

export async function gradeMock({ items, level }) {
  const system = `You are a certified OPIc (ACTFL Oral Proficiency Interview by computer) rater for Korean learners of English.
Answers are speech-to-text transcripts or typed text: ignore punctuation, capitalization and obvious transcription glitches (especially romanized Korean names).
Judge: task completion for each question type, length and development, organization (intro/body/closing, connectors), vocabulary range, grammar accuracy, tense control (past tense for experiences), and fluency signals.
For fluency use the answer length, the speaking time given for each answer (words per minute), fillers, repetitions and self-corrections visible in the transcript.
Q1 (self-introduction) counts very little. Empty or very short answers pull the grade down strongly.
Rating scale: NL, NM, NH, IL, IM1, IM2, IM3, IH, AL.
Write the report like an official proficiency report: specific to THIS test taker, citing the topics they talked about, addressed to the test taker ("~해요" style).
Write all feedback in natural Korean, except "better" which must be natural spoken English.`;
  const user = `Self-assessment level chosen by the test taker: ${level} of 6.

${items.map((it, k) => `Q${k + 1} [${TYPE_EN[it.t] || it.t}]${it.sec ? ` (spoke ${Math.round(it.sec)}s)` : ''} ${it.q}\nANSWER: ${(it.answer || '').trim() || '(no answer)'}`).join('\n\n')}

Return ONLY this JSON:
{"grade":"IM2",
 "overall":["현재 수준을 설명하는 1문장","다음 등급으로 가려면 무엇에 집중할지 1문장"],
 "summary":"2~3문장 총평",
 "strengths":["강점 1문장","..",".."],
 "improvements":["약점 1문장","..",".."],
 "competency":{
   "fluency":{"good":"유창성에서 잘하는 점 1문장","improve":"유창성에서 부족한 점 1문장"},
   "grammar":{"good":"..","improve":".."},
   "vocabulary":{"good":"..","improve":".."},
   "coherence":{"good":"구성·연결에서 잘하는 점","improve":".."}},
 "errors":{"tense":"시제 오류 분석 1~2문장 (실제 답변 속 틀린 표현 예시 → 고친 표현을 포함)","sv":"주어-동사 일치","plural":"복수형","prep":"전치사","article":"관사 (a / the / Ø)"},
 "items":[{"n":1,"score":3,"comment":"1~2문장 피드백","better":"an improved model answer in natural spoken English, 60-110 words, building on what the test taker said (empty string for no answer is NOT allowed: write a short model answer)"}]}
"strengths" and "improvements" have exactly 3 entries each. If an error type does not appear in the answers, say so briefly in that field.
"items" must have exactly ${items.length} entries, n = question number, score = 1..5.`;
  const r = await chatJson(system, user, { maxTokens: 8000 });
  const g = grade(r.grade);
  if (!g) throw new AiError(502, 'AI 채점 결과가 올바르지 않아요. 다시 시도해 주세요.');
  const comp = r.competency && typeof r.competency === 'object' ? r.competency : {};
  const errs = r.errors && typeof r.errors === 'object' ? r.errors : {};
  return {
    grade: g,
    overall: arr(r.overall, 3),
    summary: s(r.summary, 1500),
    strengths: arr(r.strengths, 4),
    improvements: arr(r.improvements, 4),
    competency: Object.fromEntries(SKILLS.map((k) => [k, { good: s(comp[k]?.good, 600), improve: s(comp[k]?.improve, 600) }])),
    errors: Object.fromEntries(ERROR_TYPES.map((k) => [k, s(errs[k], 600)])),
    items: (Array.isArray(r.items) ? r.items : []).slice(0, 20).map((it) => ({
      n: Number(it?.n) || 0,
      score: Math.max(1, Math.min(5, Number(it?.score) || 1)),
      comment: s(it?.comment, 800),
      better: s(it?.better, 1500),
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
{"grade":"IH","grade_reason":"이 등급으로 본 이유 2~3문장 (한국어)",
 "issues":[{"original":"exact substring copied from the script","fixed":"corrected text","type":"grammar|word|natural","reason":"짧은 설명 (한국어)"}],
 "corrected":"the full corrected script (same paragraphs)",
 "tips":["다음 등급으로 올리려면 ... (한국어)",".."]}
"original" must be copied EXACTLY from the script so it can be found and replaced. If there are no problems, return "issues": [] and the script unchanged as "corrected".`;
  const r = await chatJson(system, user, { maxTokens: 5000 });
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
