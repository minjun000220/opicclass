import { useEffect, useState } from 'react';
import { api } from './api.js';

// 서버에 OpenAI 키가 있는지 (한 번만 물어본다)
let statusPromise = null;
export function getAiStatus() {
  if (!statusPromise) statusPromise = api.get('/api/ai/status').catch(() => ({ chat: false, stt: false }));
  return statusPromise;
}
export function useAi() {
  const [s, setS] = useState({ chat: false, stt: false, loaded: false });
  useEffect(() => { getAiStatus().then((d) => setS({ ...d, loaded: true })); }, []);
  return s;
}

export const canRecord = typeof window !== 'undefined' && !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

function pickMime() {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return types.find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
}

// 마이크 녹음기: start() → stop() 하면 Blob 을 돌려준다.
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.start(1000);
  const startedAt = Date.now();
  return {
    startedAt,
    stop: () => new Promise((resolve) => {
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }));
      };
      if (rec.state !== 'inactive') rec.stop(); else rec.onstop();
    }),
    cancel: () => { try { rec.stop(); } catch { /* 무시 */ } stream.getTracks().forEach((t) => t.stop()); },
  };
}

// 녹음 파일을 서버로 보내 영어로 받아 적는다. hint: 스크립트 (한국어 이름 철자 힌트용)
export async function transcribeBlob(blob, hint = '') {
  if (blob.size > 4 * 1024 * 1024) throw new Error('녹음이 너무 길어요. 3분 이내로 나눠서 말해 주세요.');
  const res = await fetch(`/api/ai/transcribe${hint ? `?hint=${encodeURIComponent(hint.slice(0, 1500))}` : ''}`, {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'audio/webm' },
    body: blob,
    credentials: 'same-origin',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `받아 적기 실패 (${res.status})`);
  return data.text || '';
}

export const fmtSec = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
