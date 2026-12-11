// 음성 인식 방식 고르기
//  - 'ai'      : 서버 AI(OpenAI) 받아 적기 (서버에서 켰을 때만)
//  - 'browser' : 브라우저 음성 인식 (PC·안드로이드 Chrome·Safari 웹사이트에서 잘 됨)
//  - 'local'   : 기기 내장 인식 (Whisper, 무료·키 없음). 아이폰 홈 화면 앱·삼성 인터넷처럼
//                브라우저 인식이 안 되는 곳에서 쓴다. 처음 한 번 모델을 내려받는다.
import { useEffect, useState } from 'react';
import { useAi, canRecord, transcribeBlob } from './ai.js';

export const hasSR = typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export const localSupported = typeof window !== 'undefined' && canRecord && !!window.Worker && typeof WebAssembly === 'object';

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
const standalone = typeof window !== 'undefined' && (window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches);
// 브라우저 인식이 잘 안 되는 곳: 아이폰·아이패드 홈 화면 앱, 삼성 인터넷
export const browserSrUnreliable = (isIOS && standalone) || /SamsungBrowser/.test(ua);

const PREF_KEY = 'oig.stt';
const listeners = new Set();
let pref = (() => { try { return localStorage.getItem(PREF_KEY) || 'auto'; } catch { return 'auto'; } })();
export function setSttPref(p) {
  pref = p;
  try { localStorage.setItem(PREF_KEY, p); } catch { /* 무시 */ }
  listeners.forEach((fn) => fn(p));
}

function pickMode(ai, p) {
  if (ai.stt && canRecord) return 'ai';
  if (p === 'local' && localSupported) return 'local';
  if (p === 'browser' && hasSR) return 'browser';
  if (hasSR && !(browserSrUnreliable && localSupported)) return 'browser';
  if (localSupported) return 'local';
  return 'none';
}

export function useStt() {
  const ai = useAi();
  const [p, setP] = useState(pref);
  useEffect(() => { listeners.add(setP); return () => listeners.delete(setP); }, []);
  const mode = pickMode(ai, p);
  return {
    mode,
    record: mode === 'ai' || mode === 'local', // 녹음했다가 멈추면 받아 적는 방식
    canSwitch: mode !== 'ai' && hasSR && localSupported,
    setMode: (m) => setSttPref(m),
  };
}

// 브라우저 인식이 이 기기에서 안 되면 기기 내장 인식으로 바꾼다. 바꿨으면 true.
export function fallbackToLocal() {
  if (!localSupported) return false;
  setSttPref('local');
  return true;
}

// ---------- 기기 내장 인식 ----------
let worker = null;
let seq = 0;
const pending = new Map();
let progressFn = null;

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./localWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress' || data.type === 'working') { progressFn?.(data); return; }
      const job = pending.get(data.id);
      if (!job) return;
      pending.delete(data.id);
      if (data.type === 'error') job.reject(new Error(data.message)); else job.resolve(data);
    };
    worker.onerror = (e) => {
      pending.forEach((j) => j.reject(new Error(e.message || '음성 인식 엔진 오류')));
      pending.clear();
      worker = null;
    };
  }
  return worker;
}
const send = (msg, transfer) => new Promise((resolve, reject) => {
  const id = ++seq;
  pending.set(id, { resolve, reject });
  getWorker().postMessage({ ...msg, id }, transfer || []);
});

// 녹음을 시작할 때 미리 불러 두면 말하는 동안 모델이 준비된다.
export function preloadLocal(onProgress) {
  if (onProgress) progressFn = onProgress;
  return send({ type: 'load' }).catch(() => {});
}

// 녹음 파일 → 16kHz 모노 PCM
async function toPcm16k(blob) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  let buf;
  try {
    const bytes = await blob.arrayBuffer();
    // 옛 Safari 는 콜백 방식만 지원한다.
    buf = await new Promise((res, rej) => {
      const p = ctx.decodeAudioData(bytes, res, rej);
      if (p?.then) p.then(res, rej);
    });
  } finally {
    ctx.close?.();
  }
  const mono = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) mono[i] += d[i] / buf.numberOfChannels;
  }
  if (buf.sampleRate === 16000) return mono;
  try {
    const off = new OfflineAudioContext(1, Math.ceil(buf.duration * 16000), 16000);
    const src = off.createBufferSource();
    const one = off.createBuffer(1, mono.length, buf.sampleRate);
    one.copyToChannel(mono, 0);
    src.buffer = one;
    src.connect(off.destination);
    src.start();
    return (await off.startRendering()).getChannelData(0);
  } catch {
    // 직접 다시 샘플링 (선형 보간)
    const ratio = buf.sampleRate / 16000;
    const out = new Float32Array(Math.floor(mono.length / ratio));
    for (let i = 0; i < out.length; i++) {
      const x = i * ratio, k = Math.floor(x), f = x - k;
      out[i] = mono[k] * (1 - f) + (mono[k + 1] ?? mono[k]) * f;
    }
    return out;
  }
}

export async function transcribeLocal(blob, onProgress) {
  progressFn = onProgress || null;
  const pcm = await toPcm16k(blob);
  if (pcm.length < 16000 * 0.3) return '';
  const r = await send({ type: 'run', audio: pcm }, [pcm.buffer]);
  return r.text || '';
}

// 모드에 맞게 받아 적기
export function transcribeWith(mode, blob, { hint, onProgress } = {}) {
  return mode === 'local' ? transcribeLocal(blob, onProgress) : transcribeBlob(blob, hint);
}

// 모델 파일 크기는 내려받으면서 하나씩 알려지므로, 전체는 알려진 크기(약 41MB) 이상으로 잡는다.
const MODEL_BYTES = 41e6;
export const progressText = (p) => {
  if (p?.type !== 'progress') return '받아 적는 중…';
  const total = Math.max(p.total, MODEL_BYTES);
  return `음성 인식 모델 내려받는 중 ${Math.min(99, Math.round((p.loaded / total) * 100))}% (처음 한 번만, 약 ${Math.round(total / 1e6)}MB · 와이파이 권장)`;
};

export { srText, joinHeard, collapseRepeats } from '@shared/srtext.js';
