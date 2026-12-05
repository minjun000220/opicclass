import { useCallback, useEffect, useRef, useState } from 'react';

// 브라우저 내장 TTS(Web Speech API)로 영어 문장을 읽어 준다.
const LS_RATE = 'oig.rate';
const LS_VOICE = 'oig.voice';

function englishVoices() {
  if (typeof speechSynthesis === 'undefined') return [];
  const all = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
  const score = (v) => (/en[-_]US/i.test(v.lang) ? 0 : 1) + (/google|natural|neural|samantha|aria|jenny/i.test(v.name) ? 0 : 0.5);
  return all.sort((a, b) => score(a) - score(b));
}

// 전역 설정(속도/목소리)은 화면 전체에서 공유한다.
const listeners = new Set();
let settings = {
  rate: Number(localStorage.getItem(LS_RATE)) || 1,
  voiceURI: localStorage.getItem(LS_VOICE) || '',
};
function setSettings(patch) {
  settings = { ...settings, ...patch };
  localStorage.setItem(LS_RATE, String(settings.rate));
  localStorage.setItem(LS_VOICE, settings.voiceURI);
  listeners.forEach((l) => l(settings));
}

export function useSpeechSettings() {
  const [s, setS] = useState(settings);
  const [voices, setVoices] = useState(englishVoices);
  useEffect(() => {
    listeners.add(setS);
    const upd = () => setVoices(englishVoices());
    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.addEventListener('voiceschanged', upd);
      upd();
    }
    return () => {
      listeners.delete(setS);
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.removeEventListener('voiceschanged', upd);
    };
  }, []);
  return { ...s, voices, setRate: (rate) => setSettings({ rate }), setVoice: (voiceURI) => setSettings({ voiceURI }) };
}

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

// 문장 목록을 차례대로 읽는 플레이어. 현재 읽는 문장의 key 를 돌려준다.
export function useSpeaker() {
  const [current, setCurrent] = useState(null);
  const queue = useRef([]);
  const token = useRef(0);

  const stop = useCallback(() => {
    token.current++;
    queue.current = [];
    if (speechSupported) speechSynthesis.cancel();
    setCurrent(null);
  }, []);

  const playQueue = useCallback((items, { repeat = false } = {}) => {
    if (!speechSupported) return;
    stop();
    const my = ++token.current;
    queue.current = [...items];
    const next = () => {
      if (my !== token.current) return;
      if (!queue.current.length) {
        if (repeat) queue.current = [...items];
        else return setCurrent(null);
      }
      const item = queue.current.shift();
      const u = new SpeechSynthesisUtterance(item.text);
      u.lang = 'en-US';
      u.rate = settings.rate;
      const voice = englishVoices().find((v) => v.voiceURI === settings.voiceURI) || englishVoices()[0];
      if (voice) u.voice = voice;
      u.onend = () => setTimeout(next, 120);
      u.onerror = () => my === token.current && setCurrent(null);
      setCurrent(item.key);
      speechSynthesis.speak(u);
    };
    // Chrome: cancel 직후 바로 speak 하면 무시되는 경우가 있어 살짝 늦춘다.
    setTimeout(next, 60);
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { current, playing: current !== null, play: playQueue, stop };
}

// 문장 하나를 현재 속도/목소리 설정으로 읽는다. 끝나면 onEnd 호출.
export function speakOnce(text, { onEnd, rate } = {}) {
  if (!speechSupported) { onEnd?.(false); return () => {}; }
  speechSynthesis.cancel();
  let done = false;
  const finish = (ok) => { if (!done) { done = true; onEnd?.(ok); } };
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = rate || settings.rate;
  const voice = englishVoices().find((v) => v.voiceURI === settings.voiceURI) || englishVoices()[0];
  if (voice) u.voice = voice;
  u.onend = () => finish(true);
  u.onerror = () => finish(false);
  setTimeout(() => speechSynthesis.speak(u), 60);
  return () => { speechSynthesis.cancel(); finish(false); };
}

// 브라우저 받아쓰기 (Chrome/Edge/Safari). 없으면 null.
export function makeRecognizer() {
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  if (!SR) return null;
  const r = new SR();
  r.lang = 'en-US';
  r.continuous = true;
  r.interimResults = true;
  return r;
}
