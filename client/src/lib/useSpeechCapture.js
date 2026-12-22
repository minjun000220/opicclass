// 말하기 받아 적기 훅: 브라우저 인식 / 기기 내장 인식 / 서버 AI 중 알맞은 방식을 쓴다.
// start(onDone) 로 시작하고 stop() 하면 받아 적은 글을 onDone(text) 로 돌려준다.
import { useEffect, useRef, useState } from 'react';
import { makeRecognizer } from './speech.js';
import { startRecording } from './ai.js';
import { useStt, transcribeWith, preloadLocal, fallbackToLocal, srText, joinHeard, collapseRepeats } from './stt.js';

export function useSpeechCapture({ hint = '' } = {}) {
  const stt = useStt();
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const doneRef = useRef(() => {});
  const recRef = useRef(null);
  const wantRef = useRef(false);
  const finalRef = useRef('');
  const sessionRef = useRef('');
  const interimRef = useRef('');
  const audioRef = useRef(null);

  useEffect(() => () => { wantRef.current = false; recRef.current?.abort?.(); audioRef.current?.cancel(); }, []);

  const listenOnce = () => {
    const rec = makeRecognizer();
    recRef.current = rec;
    const base = finalRef.current;
    rec.onresult = (e) => {
      const { final, interim: tmp } = srText(e.results);
      sessionRef.current = final;
      interimRef.current = tmp;
      setInterim(joinHeard(joinHeard(base, final), tmp));
    };
    rec.onerror = (e) => {
      if (['not-allowed', 'service-not-allowed', 'network', 'language-not-supported'].includes(e.error)) {
        wantRef.current = false;
        if (e.error !== 'not-allowed' && fallbackToLocal()) {
          setError('이 기기에서는 브라우저 음성 인식이 안 돼서 기기 내장 인식으로 바꿨어요. 마이크 버튼을 눌러 다시 말해 주세요.');
        } else {
          setError('마이크 권한이 꺼져 있어요. 휴대폰·브라우저 설정에서 이 사이트의 마이크를 허용해 주세요.');
        }
      }
    };
    rec.onend = () => {
      finalRef.current = joinHeard(joinHeard(base, sessionRef.current), interimRef.current);
      sessionRef.current = '';
      interimRef.current = '';
      if (wantRef.current) {
        try { listenOnce(); } catch { wantRef.current = false; }
        return;
      }
      setListening(false);
      setInterim('');
      doneRef.current(collapseRepeats(finalRef.current));
    };
    rec.start();
  };

  const start = async (onDone) => {
    doneRef.current = onDone || (() => {});
    setError('');
    setInterim('');
    if (stt.record) {
      try {
        audioRef.current = await startRecording();
        setListening(true);
        if (stt.mode === 'local') preloadLocal(setStatus);
      } catch {
        setError('마이크를 켜지 못했어요. 휴대폰·브라우저 설정에서 마이크를 허용해 주세요.');
      }
      return;
    }
    finalRef.current = '';
    sessionRef.current = '';
    interimRef.current = '';
    wantRef.current = true;
    setListening(true);
    try { listenOnce(); } catch { wantRef.current = false; setListening(false); setError('음성 인식을 시작하지 못했어요.'); }
  };

  const stop = async () => {
    if (!stt.record) {
      wantRef.current = false;
      recRef.current?.stop();
      return;
    }
    const r = audioRef.current;
    audioRef.current = null;
    setListening(false);
    if (!r) return;
    const blob = await r.stop();
    setBusy(true);
    try {
      doneRef.current(collapseRepeats(await transcribeWith(stt.mode, blob, { hint, onProgress: setStatus })));
    } catch (e) {
      setError(stt.mode === 'local' ? `기기 내장 인식에 실패했어요: ${e.message}` : e.message);
    } finally {
      setBusy(false);
      setStatus(null);
    }
  };

  return { stt, listening, busy, status, interim, error, setError, start, stop };
}
