// 스크립트와 학생이 말한 내용(음성 인식 결과)을 단어 단위로 맞춰 본다.
//  - ok: 맞게 말함 / missing: 빠뜨림 / unclear: 다른 단어로 들림(발음 확인) / extra: 스크립트에 없는 말
// 축약형(I'm ↔ I am), 숫자(3 ↔ three), 하이픈, 대소문자·문장부호 차이는 같은 것으로 본다.

const CONTRACT = {
  "can't": ['can', 'not'], "won't": ['will', 'not'], "shan't": ['shall', 'not'], "ain't": ['am', 'not'],
  "let's": ['let', 'us'], "y'all": ['you', 'all'], cannot: ['can', 'not'], gonna: ['going', 'to'], wanna: ['want', 'to'], gotta: ['got', 'to'],
};
const S_IS = new Set(['it', 'that', 'there', 'he', 'she', 'what', 'where', 'who', 'here', 'how', 'when', 'why', 'this', 'everything', 'everyone', 'nobody', 'somebody', 'someone', 'something', 'nothing']);
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ORD = { first: '1st', second: '2nd', third: '3rd' };
// 같은 뜻으로 볼 단어 (축약형을 풀었을 때 애매한 것 포함)
const EQUIV = [['would', 'had'], ['is', 'has'], ['ok', 'okay'], ['alright', 'all', 'right'], ['percent', '%'], ['and', '&'], ['mom', 'mum'], ['gray', 'grey'], ['color', 'colour'], ['favorite', 'favourite'], ['center', 'centre'], ['theater', 'theatre'], ['realize', 'realise']];
const EQ = new Map();
EQUIV.forEach((g) => g.forEach((w) => EQ.set(w, g[0])));

function numberWords(n) {
  if (n < 20) return [ONES[n]];
  if (n < 100) return n % 10 ? [TENS[Math.floor(n / 10)], ONES[n % 10]] : [TENS[n / 10]];
  if (n < 1000) return [ONES[Math.floor(n / 100)], 'hundred', ...(n % 100 ? numberWords(n % 100) : [])];
  return null;
}

// 한 단어(표시용 토큰)를 비교용 단위 여러 개로 바꾼다.
function units(token) {
  let w = token.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9'%&-]/g, '');
  w = w.replace(/^'+|'+$/g, '');
  if (!w) return [];
  if (w.includes('-')) return w.split('-').flatMap(units);
  if (CONTRACT[w]) return CONTRACT[w];
  if (/^\d+$/.test(w)) {
    const n = Number(w);
    if (n >= 1900 && n < 2100) return [w]; // 연도는 그대로 (인식기도 보통 숫자로 적는다)
    return numberWords(n) || [w];
  }
  if (/^\d+(st|nd|rd|th)$/.test(w)) return [w];
  let m;
  if ((m = w.match(/^(.+)n't$/))) return [m[1] === 'ca' ? 'can' : m[1], 'not'];
  if ((m = w.match(/^(.+)'(m|re|ve|ll|d)$/))) return [m[1], { m: 'am', re: 'are', ve: 'have', ll: 'will', d: 'would' }[m[2]]];
  if ((m = w.match(/^(.+)'s$/)) && S_IS.has(m[1])) return [m[1], 'is'];
  if (ORD[w]) return [ORD[w]];
  return [w];
}
const key = (u) => EQ.get(u) || u;

// 표시용 토큰 목록과, 토큰마다의 비교 단위
export function tokenize(text) {
  const tokens = (text || '').split(/\s+/).filter(Boolean);
  const flat = [];
  tokens.forEach((t, ti) => units(t).forEach((u) => flat.push({ u: key(u), raw: u, ti })));
  return { tokens, flat };
}

export function compare(script, heard) {
  const A = tokenize(script);
  const B = tokenize(heard);
  const a = A.flat, b = B.flat;
  const n = a.length, m = b.length;
  // LCS
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i].u === b[j].u ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i].u === b[j].u) { ops.push({ op: 'ok', i, j }); i++; j++; }
    else if (j < m && (i === n || dp[i][j + 1] > dp[i + 1][j])) { ops.push({ op: 'extra', j }); j++; }
    else { ops.push({ op: 'missing', i }); i++; }
  }

  // 맞은 단어 사이의 빠짐/추가를 짝지어 "다르게 들림"으로 본다.
  const unitState = Array(n).fill('ok');
  const heardFor = Array(n).fill(null);
  const extras = [];
  let k = 0;
  while (k < ops.length) {
    if (ops[k].op === 'ok') { k++; continue; }
    const miss = [], ext = [];
    while (k < ops.length && ops[k].op !== 'ok') {
      if (ops[k].op === 'missing') miss.push(ops[k].i); else ext.push(ops[k].j);
      k++;
    }
    const pairs = Math.min(miss.length, ext.length);
    for (let p = 0; p < miss.length; p++) {
      if (p < pairs) { unitState[miss[p]] = 'unclear'; heardFor[miss[p]] = b[ext[p]].raw; }
      else unitState[miss[p]] = 'missing';
    }
    ext.slice(pairs).forEach((x) => extras.push(b[x].raw));
  }

  // 표시용 토큰 상태 (토큰 안의 단위 중 가장 나쁜 상태)
  const rank = { ok: 0, unclear: 1, missing: 2 };
  const words = A.tokens.map((t) => ({ text: t, state: 'ok', heard: [] }));
  a.forEach((x, idx) => {
    const w = words[x.ti];
    if (rank[unitState[idx]] > rank[w.state]) w.state = unitState[idx];
    if (heardFor[idx]) w.heard.push(heardFor[idx]);
  });

  const okCount = unitState.filter((s) => s === 'ok').length;
  return {
    words,
    total: n,
    ok: okCount,
    missed: unitState.filter((s) => s === 'missing').length,
    unclear: unitState.filter((s) => s === 'unclear').length,
    extra: extras.length,
    extras,
    score: n ? Math.round((okCount / n) * 100) : 0,
  };
}

// 연속으로 빠뜨린 부분을 구절로 묶는다.
export function missingPhrases(words) {
  const out = [];
  let cur = [];
  words.forEach((w) => {
    if (w.state === 'missing') cur.push(w.text);
    else if (cur.length) { out.push(cur.join(' ')); cur = []; }
  });
  if (cur.length) out.push(cur.join(' '));
  return out;
}

// 첫 글자 힌트: "Describe" → "D_______"
export function hintWord(w) {
  return w.replace(/[A-Za-z]+/g, (s, off) => (off === w.search(/[A-Za-z]/) ? s[0] + '_'.repeat(s.length - 1) : '_'.repeat(s.length)));
}
