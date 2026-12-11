import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { speakOnce, makeRecognizer } from '../lib/speech.js';
import { splitParagraphs } from '../lib/text.js';
import { compare, missingPhrases, hintWord } from '@shared/compare.js';
import { TypeBadge } from './Badges.jsx';
import { startRecording, fmtSec } from '../lib/ai.js';
import { useStt, hasSR, transcribeWith, preloadLocal, fallbackToLocal, progressText, srText, joinHeard, collapseRepeats } from '../lib/stt.js';
import SttSwitch from './SttSwitch.jsx';

const MODES = [
  { id: 'read', label: '보면서 말하기', hint: '스크립트를 보면서 소리 내어 읽어요. 발음 점검용' },
  { id: 'hint', label: '첫 글자 힌트', hint: '단어의 첫 글자만 보고 떠올려요' },
  { id: 'hidden', label: '안 보고 말하기', hint: '외운 대로 말해요. 실전 연습' },
];
const MODE_LABEL = { read: '보면서', hint: '힌트', hidden: '암기' };
const scoreClass = (s) => (s == null ? '' : s >= 90 ? 'great' : s >= 70 ? 'good' : 'low');

export default function PracticeTab({ linkId, isTeacher, studentName }) {
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get(`/api/spaces/${linkId}/practice`).then((d) => {
    setList(d.questions);
    setSel((cur) => cur ?? d.questions[0]?.id ?? null);
  }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [linkId]);

  if (error) return <p className="error page">{error}</p>;
  if (!list) return <div className="loading">불러오는 중…</div>;
  if (!list.length) {
    return (
      <div className="practice-empty card">
        <h3>아직 연습할 스크립트가 없어요</h3>
        <p className="muted">{isTeacher ? '스크립트 탭에서 문제에 스크립트를 쓰고 학생에게 공개(체크)하면 여기에 나와요.' : '선생님이 스크립트를 써 주시면 여기서 외우고 말하기 연습을 할 수 있어요.'}</p>
      </div>
    );
  }

  const q = list.find((x) => x.id === sel) || list[0];
  const groups = [];
  list.forEach((x) => {
    const g = groups[groups.length - 1];
    if (g && g.title === x.topic_title) g.items.push(x);
    else groups.push({ title: x.topic_title, items: [x] });
  });
  const practiced = list.filter((x) => x.stats);
  const avgBest = practiced.length ? Math.round(practiced.reduce((n, x) => n + x.stats.best, 0) / practiced.length) : null;

  return (
    <div className="practice">
      <aside className="practice-list">
        <div className="practice-summary">
          <div><b>{practiced.length}</b>/{list.length}<span>연습한 문제</span></div>
          <div><b>{avgBest ?? '–'}</b>{avgBest != null && '%'}<span>평균 최고점</span></div>
        </div>
        {isTeacher && <p className="muted small pl-note">{studentName} 학생의 연습 기록이에요. 선생님이 연습해도 기록은 남지 않아요.</p>}
        {groups.map((g) => (
          <div key={g.title} className="pl-group">
            <h4>{g.title}</h4>
            {g.items.map((x) => (
              <button key={x.id} className={`pl-item ${x.id === q.id ? 'on' : ''}`} onClick={() => setSel(x.id)}>
                <TypeBadge type={x.qtype} />
                <span className="pl-text">{x.ko || x.text}</span>
                <span className={`pl-score ${scoreClass(x.stats?.best)}`} title={x.stats ? `최고 ${x.stats.best}% · 최근 ${x.stats.last}% · ${x.stats.tries}회` : '연습 전'}>
                  {x.stats ? `${x.stats.best}%` : '–'}
                </span>
              </button>
            ))}
          </div>
        ))}
      </aside>
      <Practice key={q.id} q={q} isTeacher={isTeacher} onSaved={load} />
    </div>
  );
}

function Practice({ q, isTeacher, onSaved }) {
  const sentences = useMemo(() => splitParagraphs(q.script).flat(), [q.script]);
  const [mode, setMode] = useState('hidden');
  const [scope, setScope] = useState(null); // null = 전체, 숫자 = 그 문장만
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [heard, setHeard] = useState('');
  const [result, setResult] = useState(null);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [peek, setPeek] = useState(false);
  const [msg, setMsg] = useState('');
  const recRef = useRef(null);
  const wantRef = useRef(false);
  const finalRef = useRef('');
  const interimRef = useRef('');
  const sessionRef = useRef('');
  const stopSpeak = useRef(() => {});
  // 음성 인식 방식: 브라우저 인식, 또는 녹음 → 받아 적기(기기 내장 인식 / 서버 AI)
  const stt = useStt();
  const useWhisper = stt.record;
  const voiceOK = stt.mode !== 'none';
  const [sttStatus, setSttStatus] = useState(null);
  const aiRec = useRef(null);
  const [recSec, setRecSec] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  useEffect(() => { if (useWhisper && !typed) setTyping(false); }, [useWhisper]);
  useEffect(() => {
    if (!listening || !useWhisper) return undefined;
    const t = setInterval(() => setRecSec(Math.round((Date.now() - (aiRec.current?.startedAt || Date.now())) / 1000)), 500);
    return () => clearInterval(t);
  }, [listening, useWhisper]);

  const target = scope == null ? sentences.join(' ') : sentences[scope];
  // 화면에는 문장마다 한 줄씩 보여 준다.
  const lines = scope == null ? sentences : [sentences[scope]];
  useEffect(() => () => { wantRef.current = false; recRef.current?.abort?.(); aiRec.current?.cancel(); stopSpeak.current(); }, []);
  useEffect(() => { setResult(null); setHeard(''); setTyped(''); setMsg(''); }, [scope, mode]);

  const say = (text, rate) => { stopSpeak.current(); stopSpeak.current = speakOnce(text, { rate }); };

  const evaluate = (text) => {
    const r = compare(target, text);
    setHeard(text);
    setResult(r);
    if (!text.trim()) { setMsg(`말한 내용이 인식되지 않았어요. 마이크 가까이에서 또박또박 다시 말해 보세요.${stt.mode === 'browser' && stt.canSwitch ? ' 계속 안 되면 아래 "기기 내장" 인식으로 바꿔 보세요.' : ''}`); return; }
    setMsg('');
    if (!isTeacher && scope == null) {
      api.post(`/api/questions/${q.id}/practice`, { mode, score: r.score, missed: r.missed, unclear: r.unclear, total: r.total })
        .then(onSaved).catch(() => {});
    }
  };

  const listenOnce = () => {
    const rec = makeRecognizer();
    recRef.current = rec;
    // 이번 인식 세션의 결과는 매번 목록 전체에서 다시 만든다 (같은 문장이 여러 번 찍히는 것 방지).
    const base = finalRef.current;
    rec.onresult = (e) => {
      const { final, interim: tmp } = srText(e.results);
      sessionRef.current = final;
      interimRef.current = tmp;
      setInterim(joinHeard(joinHeard(base, final), tmp));
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'network' || e.error === 'language-not-supported') {
        wantRef.current = false;
        // 이 기기에서 브라우저 인식이 안 되면 기기 내장 인식으로 바꾼다.
        if (e.error !== 'not-allowed' && fallbackToLocal()) {
          setMsg('이 기기에서는 브라우저 음성 인식이 안 돼서 기기 내장 인식으로 바꿨어요. 마이크 버튼을 눌러 다시 말해 주세요.');
        } else {
          setMsg('마이크 권한이 꺼져 있어요. 브라우저(또는 휴대폰 설정)에서 이 사이트의 마이크를 허용하거나, 타이핑으로 확인해 주세요.');
        }
      }
    };
    // 말을 잠깐 멈추면 인식이 끝나 버리는 브라우저가 있어서, 멈춤 버튼을 누를 때까지 다시 켠다.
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
      evaluate(collapseRepeats(finalRef.current));
    };
    rec.start();
  };

  const startWhisper = async () => {
    stopSpeak.current();
    setResult(null);
    setMsg('');
    setRecSec(0);
    try {
      aiRec.current = await startRecording();
      setListening(true);
      // 기기 내장 인식: 말하는 동안 모델을 미리 불러 둔다.
      if (stt.mode === 'local') preloadLocal(setSttStatus);
    } catch {
      setMsg('마이크를 켜지 못했어요. 브라우저 설정에서 이 사이트의 마이크를 허용해 주세요.');
    }
  };
  const stopWhisper = async () => {
    const r = aiRec.current;
    aiRec.current = null;
    setListening(false);
    if (!r) return;
    const blob = await r.stop();
    setTranscribing(true);
    try {
      evaluate(collapseRepeats(await transcribeWith(stt.mode, blob, { hint: q.script, onProgress: setSttStatus })));
    } catch (e) {
      setMsg(stt.mode === 'local' ? `기기 내장 인식에 실패했어요: ${e.message}` : e.message);
    } finally {
      setTranscribing(false);
      setSttStatus(null);
    }
  };

  const start = () => {
    if (useWhisper) return startWhisper();
    stopSpeak.current();
    finalRef.current = '';
    interimRef.current = '';
    sessionRef.current = '';
    setInterim('');
    setResult(null);
    setMsg('');
    wantRef.current = true;
    setListening(true);
    try { listenOnce(); } catch { wantRef.current = false; setListening(false); setMsg('음성 인식을 시작하지 못했어요. 타이핑으로 확인해 주세요.'); }
  };
  const stop = () => {
    if (useWhisper) return stopWhisper();
    wantRef.current = false;
    recRef.current?.stop();
  };

  // 문장별 점수 (전체 연습 결과에서)
  const perSentence = useMemo(() => {
    if (!result || scope != null) return null;
    let pos = 0;
    return sentences.map((s, idx) => {
      const n = s.split(/\s+/).filter(Boolean).length;
      const ws = result.words.slice(pos, pos + n);
      pos += n;
      const scored = ws.filter((w) => w.state !== 'korean');
      const ok = scored.filter((w) => w.state === 'ok').length;
      return { idx, text: s, score: scored.length ? Math.round((ok / scored.length) * 100) : 100, bad: scored.length - ok };
    });
  }, [result, scope, sentences]);

  // 결과 단어들을 문장(줄)별로 나눈다. 문장의 단어 수와 비교 결과의 단어 수는 같다.
  const markedLines = useMemo(() => {
    if (!result) return [];
    let pos = 0;
    return lines.map((l) => {
      const n = l.split(/\s+/).filter(Boolean).length;
      const ws = result.words.slice(pos, pos + n);
      pos += n;
      return ws;
    });
  }, [result, lines]);

  const unclearWords = result ? result.words.filter((w) => w.state === 'unclear') : [];
  const phrases = result ? missingPhrases(result.words) : [];
  const showText = mode === 'read' || peek || result;

  return (
    <section className="practice-main">
      <div className="card pq">
        <div className="pq-head">
          <TypeBadge type={q.qtype} />
          <span className="muted small">{q.topic_title}</span>
          <button className="btn soft xs" onClick={() => say(q.text)}>🔊 문제 듣기</button>
        </div>
        <p className="pq-text">{q.text}</p>
        {q.ko && <p className="ko">{q.ko}</p>}
      </div>

      <div className="card pr">
        <div className="pr-controls">
          <div className="seg mini">
            {MODES.map((m) => <button key={m.id} className={mode === m.id ? 'on' : ''} onClick={() => setMode(m.id)} title={m.hint}>{m.label}</button>)}
          </div>
          <div className="pr-scope">
            <select value={scope ?? ''} onChange={(e) => setScope(e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">전체 스크립트 ({sentences.length}문장)</option>
              {sentences.map((s, i) => <option key={i} value={i}>{i + 1}번 문장 · {s.slice(0, 40)}{s.length > 40 ? '…' : ''}</option>)}
            </select>
            {scope != null && (
              <>
                <button className="btn ghost xs" disabled={scope === 0} onClick={() => setScope(scope - 1)}>‹ 이전</button>
                <button className="btn ghost xs" disabled={scope === sentences.length - 1} onClick={() => setScope(scope + 1)}>다음 ›</button>
              </>
            )}
          </div>
        </div>
        <p className="muted small">{MODES.find((m) => m.id === mode).hint}{scope != null && ' · 한 문장 연습은 기록에 남지 않아요.'}</p>

        <div className={`pr-script ${showText ? '' : 'covered'}`}>
          {result ? (
            <div className="lines marked">
              {markedLines.map((ws, li) => (
                <p key={li}>
                  {ws.map((w, i) => (
                    <span key={i}><span className={`w ${w.state}`} title={w.state === 'unclear' ? `"${w.heard.join(' ')}"(으)로 들렸어요` : w.state === 'missing' ? '빠뜨린 단어' : w.state === 'korean' ? '한국어 이름: 영어 음성 인식이 받아 적지 못해서 채점에서 빼요' : ''}>{w.text}</span>{' '}</span>
                  ))}
                </p>
              ))}
            </div>
          ) : showText || mode === 'hint' ? (
            <div className={`lines ${mode === 'hint' && !peek ? 'hint' : ''}`}>
              {lines.map((l, li) => <p key={li}>{mode === 'hint' && !peek ? l.split(/\s+/).map(hintWord).join(' ') : l}</p>)}
            </div>
          ) : (
            <div className="cover-msg">
              <span>🙈 스크립트가 가려져 있어요</span>
              <button className="btn ghost xs" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}>누르고 있는 동안 보기</button>
            </div>
          )}
        </div>
        {mode === 'hint' && !result && (
          <button className="btn ghost xs" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}>누르고 있는 동안 전체 보기</button>
        )}

        <div className="pr-actions">
          {!typing && voiceOK && (
            <button className={`mic big ${listening ? 'on' : ''}`} disabled={transcribing} onClick={listening ? stop : start}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12z" /></svg>
              {listening ? '다 말했어요 · 확인하기' : result ? '다시 말하기' : '말하기 시작'}
            </button>
          )}
          <button className="btn soft sm" onClick={() => say(target, 0.9)}>🔊 모범 발음 듣기</button>
          {voiceOK && <button className="btn ghost sm" onClick={() => setTyping(!typing)}>{typing ? '🎤 말로 확인' : '⌨️ 타이핑으로 확인'}</button>}
          {stt.mode === 'ai' && <span className="ai-chip" title="녹음한 목소리를 AI(OpenAI Whisper)가 받아 적어요">✨ AI 받아 적기</span>}
        </div>
        {!listening && !transcribing && <SttSwitch stt={stt} />}
        {listening && (useWhisper
          ? <p className="live rec">● 녹음 중 {fmtSec(recSec)} · 다 말했으면 버튼을 눌러 주세요</p>
          : <p className="live">{interim || '듣고 있어요… 외운 대로 말해 보세요.'}</p>)}
        {transcribing && <p className="live ai">{stt.mode === 'local' ? progressText(sttStatus) : '✨ AI가 받아 적는 중…'}</p>}
        {listening && sttStatus?.type === 'progress' && <p className="muted small">{progressText(sttStatus)}</p>}
        {(typing || !voiceOK) && (
          <div className="pr-typing">
            {!voiceOK && <p className="muted small">이 브라우저는 음성 인식·녹음을 지원하지 않아요. 외운 내용을 타이핑해서 빠진 곳을 확인하세요. (Chrome·Safari 최신 버전에서는 말로 확인할 수 있어요)</p>}
            <textarea rows={5} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="외운 스크립트를 적어 보세요." />
            <button className="btn primary sm" disabled={!typed.trim()} onClick={() => evaluate(typed)}>확인하기</button>
          </div>
        )}
        {msg && <p className="error small">{msg}</p>}
      </div>

      {result && heard.trim() && (
        <div className="card pres">
          <div className="pres-top">
            <div className={`pres-score ${scoreClass(result.score)}`}>{result.score}<small>%</small></div>
            <div className="pres-stats">
              <div><b>{result.ok}</b><span>맞게 말함</span></div>
              <div className="m"><b>{result.missed}</b><span>빠진 단어</span></div>
              <div className="u"><b>{result.unclear}</b><span>다르게 들림</span></div>
              <div><b>{result.extra}</b><span>추가로 말함</span></div>
            </div>
          </div>
          <p className="muted small legend"><span className="w ok">맞음</span> <span className="w missing">빠짐</span> <span className="w unclear">다르게 들림 → 발음 확인</span>{result.korean > 0 && <> <span className="w korean">한국어 이름 (채점 제외)</span></>}</p>
          {result.korean > 0 && <p className="muted small ko-note">스크립트의 한국어 이름 {result.korean}개(예: {result.words.filter((w) => w.state === 'korean').slice(0, 3).map((w) => w.text.replace(/[^A-Za-z\uAC00-\uD7A3’'-]/g, '')).join(', ')})는 영어 음성 인식이 정확히 받아 적지 못해서 점수에서 뺐어요. 이 단어는 🔊 모범 발음과 비교해 직접 확인해 주세요.</p>}

          {unclearWords.length > 0 && (
            <div className="pres-sec">
              <h4>발음 확인이 필요한 단어</h4>
              <p className="muted small">스크립트와 다른 단어로 인식됐어요. 들어 보고 다시 말해 보세요.</p>
              <div className="pron-list">
                {unclearWords.map((w, i) => (
                  <button key={i} className="pron" onClick={() => say(w.text.replace(/[^A-Za-z0-9'’ -]/g, ''), 0.8)}>
                    <b>{w.text.replace(/[^A-Za-z0-9'’-]/g, '')}</b><span>→ "{w.heard.join(' ')}"로 들림</span><i>🔊</i>
                  </button>
                ))}
              </div>
            </div>
          )}

          {phrases.length > 0 && (
            <div className="pres-sec">
              <h4>빠뜨린 부분</h4>
              <div className="miss-list">
                {phrases.map((p, i) => <button key={i} className="miss" onClick={() => say(p, 0.9)}>{p} <i>🔊</i></button>)}
              </div>
            </div>
          )}

          {perSentence && perSentence.some((s) => s.bad) && (
            <div className="pres-sec">
              <h4>문장별 결과</h4>
              <div className="sent-list">
                {perSentence.map((s) => (
                  <div key={s.idx} className={`sent ${s.bad ? '' : 'clean'}`}>
                    <span className={`sent-score ${scoreClass(s.score)}`}>{s.score}%</span>
                    <span className="sent-text">{s.text}</span>
                    {s.bad > 0 && <button className="btn soft xs" onClick={() => setScope(s.idx)}>이 문장 연습</button>}
                  </div>
                ))}
              </div>
            </div>
          )}

          <details className="heard">
            <summary>인식된 내 말 보기</summary>
            <p>{heard}</p>
          </details>
          {result.score === 100 && <p className="success">완벽해요! 빠진 단어 없이 모두 말했어요. 🎉</p>}
          <p className="muted small">음성 인식으로 확인하는 방식이라, 주변이 시끄럽거나 너무 빠르게 말하면 맞게 말해도 다르게 들릴 수 있어요.</p>
        </div>
      )}
    </section>
  );
}
