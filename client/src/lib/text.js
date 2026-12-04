// 스크립트를 문단 → 문장으로 나눈다.
const SPLIT = /(?<=[.!?…]["'”’)\]]?)\s+(?=["'“‘(\[]?[A-Z0-9])/;
// 흔한 약어 뒤에서는 자르지 않는다.
const ABBR = /\b(Mr|Mrs|Ms|Dr|St|vs|etc|e\.g|i\.e|Jr|Sr)\.$/i;

export function splitParagraphs(script) {
  return (script || '')
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(splitSentences);
}

export function splitSentences(text) {
  const parts = text.split(SPLIT);
  const out = [];
  for (const p of parts) {
    if (out.length && ABBR.test(out[out.length - 1])) out[out.length - 1] += ' ' + p;
    else out.push(p);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

export const wordCount = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length;
