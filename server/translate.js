import { getDb } from './db.js';

// 번역 공급자 선택:
//  - DEEPL_API_KEY 가 있으면 DeepL
//  - GOOGLE_TRANSLATE_API_KEY 가 있으면 Google Cloud Translation
//  - 둘 다 없으면 MyMemory 무료 API (키 불필요, 하루 사용량 제한 있음)
// 번역 결과는 DB에 캐시되고, 강사가 직접 고친 번역은 그대로 유지된다.

async function deepl(texts) {
  const key = process.env.DEEPL_API_KEY;
  const host = key.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
  const res = await fetch(`https://${host}/v2/translate`, {
    method: 'POST',
    headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: texts, source_lang: 'EN', target_lang: 'KO' }),
  });
  if (!res.ok) throw new Error(`DeepL ${res.status}`);
  const data = await res.json();
  return data.translations.map((t) => t.text);
}

async function google(texts) {
  const key = process.env.GOOGLE_TRANSLATE_API_KEY;
  const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(key)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: texts, source: 'en', target: 'ko', format: 'text' }),
  });
  if (!res.ok) throw new Error(`Google ${res.status}`);
  const data = await res.json();
  return data.data.translations.map((t) => t.translatedText);
}

async function mymemory(texts) {
  const out = [];
  for (const t of texts) {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(t)}&langpair=en|ko`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`MyMemory ${res.status}`);
    const data = await res.json();
    if (data.responseStatus !== 200 && data.responseStatus !== '200') throw new Error(data.responseDetails || 'MyMemory error');
    out.push(data.responseData.translatedText);
  }
  return out;
}

function provider() {
  if (process.env.DEEPL_API_KEY) return deepl;
  if (process.env.GOOGLE_TRANSLATE_API_KEY) return google;
  return mymemory;
}

const PUT_SQL = `
  INSERT INTO translations (source, target, edited, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)
  ON CONFLICT(source) DO UPDATE SET target = excluded.target, edited = excluded.edited, updated_at = excluded.updated_at
  WHERE translations.edited = 0 OR excluded.edited = 1
`;

export async function translateSentences(sentences) {
  const db = await getDb();
  const unique = [...new Set(sentences.map((s) => s.trim()).filter(Boolean))].slice(0, 200);
  const result = new Map();
  const missing = [];
  const rows = unique.length
    ? await db.all(`SELECT source, target, edited FROM translations WHERE source IN (${unique.map(() => '?').join(',')})`, ...unique)
    : [];
  rows.forEach((row) => result.set(row.source, { target: row.target, edited: !!row.edited }));
  unique.forEach((s) => !result.has(s) && missing.push(s));
  let error = null;
  if (missing.length) {
    try {
      const translated = await provider()(missing);
      for (let i = 0; i < missing.length; i++) {
        const s = missing[i];
        const t = translated[i];
        if (t) {
          await db.run(PUT_SQL, s, t, 0);
          result.set(s, { target: t, edited: false });
        }
      }
    } catch (e) {
      error = `자동 번역을 가져오지 못했습니다 (${e.message}).`;
    }
  }
  return {
    error,
    translations: sentences.map((s) => {
      const r = result.get(s.trim());
      return { source: s, target: r ? r.target : null, edited: r ? r.edited : false };
    }),
  };
}

export async function saveTranslation(source, target) {
  const db = await getDb();
  await db.run(PUT_SQL, source.trim(), target.trim(), 1);
}
