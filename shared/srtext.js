// ---------- 브라우저 인식 결과 정리 ----------
// 안드로이드 Chrome 등은 이미 확정된 문장을 다시 보내거나, 앞 결과를 포함한 더 긴 결과를
// 또 보내서 같은 문장이 여러 번 찍힌다. 결과 목록 전체에서 다시 만들고 겹치는 건 합친다.
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
export function srText(results) {
  const finals = [];
  let interim = '';
  for (let k = 0; k < results.length; k++) {
    const r = results[k];
    const text = (r[0]?.transcript || '').trim();
    if (!text) continue;
    if (!r.isFinal) { interim += ` ${text}`; continue; }
    const last = finals[finals.length - 1];
    if (last && norm(text).startsWith(norm(last))) finals[finals.length - 1] = text; // 앞 결과를 포함한 더 긴 결과
    else if (last && norm(last).includes(norm(text))) continue; // 이미 들어간 결과
    else finals.push(text);
  }
  return { final: finals.join(' '), interim: interim.trim() };
}

// 이어 붙일 때 겹치는 부분(앞 끝 = 뒤 시작)은 한 번만
export function joinHeard(a, b) {
  a = a.trim(); b = b.trim();
  if (!a) return b;
  if (!b) return a;
  const A = a.split(/\s+/), B = b.split(/\s+/);
  const w = (x) => norm(x);
  if (norm(a).endsWith(norm(b))) return a;
  for (let n = Math.min(A.length, B.length); n >= 2; n--) {
    if (A.slice(-n).map(w).join(' ') === B.slice(0, n).map(w).join(' ')) return [...A, ...B.slice(n)].join(' ');
  }
  return `${a} ${b}`;
}

// 바로 붙어서 되풀이된 3단어 이상 구간은 한 번만 남긴다 (A B C A B C → A B C).
export function collapseRepeats(text) {
  let words = text.trim().split(/\s+/).filter(Boolean);
  let changed = true;
  while (changed) {
    changed = false;
    for (let n = Math.floor(words.length / 2); n >= 3 && !changed; n--) {
      for (let i = 0; i + 2 * n <= words.length; i++) {
        const x = words.slice(i, i + n).map(norm).join(' ');
        if (x && x === words.slice(i + n, i + 2 * n).map(norm).join(' ')) { words.splice(i + n, n); changed = true; break; }
      }
    }
  }
  return words.join(' ');
}
