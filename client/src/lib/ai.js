import { useEffect, useState } from 'react';
import { api } from './api.js';

// 서버에서 AI 기능이 켜져 있는지. 화면을 열 때마다 다시 물어본다
// (오래 열어 둔 앱이 예전 상태를 계속 쓰지 않도록).
const OFF = { chat: false, stt: false };
let current = OFF;
const listeners = new Set();
const setStatus = (s) => { current = s; listeners.forEach((fn) => fn(s)); };
export function getAiStatus() {
  return api.get('/api/ai/status').then((d) => { setStatus({ chat: !!d.chat, stt: !!d.stt }); return current; }).catch(() => current);
}
// 서버가 "AI 꺼짐"이라고 하면 바로 기존 방식(브라우저 음성 인식)으로 돌아간다.
export function aiOff() { setStatus(OFF); }
export function useAi() {
  const [s, setS] = useState({ ...current, loaded: false });
  useEffect(() => {
    const fn = (x) => setS({ ...x, loaded: true });
    listeners.add(fn);
    getAiStatus().then(fn);
    return () => listeners.delete(fn);
  }, []);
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
  if (res.status === 503) {
    aiOff();
    throw new Error('AI 받아 적기가 꺼져 있어서 브라우저 음성 인식으로 바꿨어요. 마이크 버튼을 눌러 다시 말해 주세요.');
  }
  if (!res.ok) throw new Error(data.error || `받아 적기 실패 (${res.status})`);
  return data.text || '';
}

export const fmtSec = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
