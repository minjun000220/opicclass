// 문장 연습: 문장 유형별·OPIc 주제별로 한 문장씩 듣고 말하고, 발음·빠진 단어 확인 + AI 피드백
import { useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { speakOnce } from '../lib/speech.js';
import { useAi } from '../lib/ai.js';
import { useSpeechCapture } from '../lib/useSpeechCapture.js';
import { progressText } from '../lib/stt.js';
import { compare } from '@shared/compare.js';
import { TYPE_GROUPS, TOPIC_GROUPS, SENTENCE_LEVELS, LEVEL_HINT } from '@shared/sentences.js';
import SttSwitch from './SttSwitch.jsx';

const MODES = [
  { id: 'see', label: '보고 말하기', hint: '영어 문장을 보면서 따라 말해요. 발음 점검용' },
  { id: 'listen', label: '듣고 말하기', hint: '문장을 듣고 따라 말해요. 영어는 가려져 있어요' },
  { id: 'ko', label: '한국어 보고 말하기', hint: '한국어만 보고 영어로 말해요. 실전 연습' },
];
const pref = (k, d) => { try { return localStorage.getItem(`oig.sent.${k}`) || d; } catch { return d; } };
const savePref = (k, v) => { try { localStorage.setItem(`oig.sent.${k}`, v); } catch { /* 무시 */ } };
const scoreClass = (s) => (s == null ? '' : s >= 90 ? 'great' : s >= 70 ? 'good' : 'low');
const hasKoreanSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;

export default function SentenceTab({ linkId, space, isTeacher, reload }) {
  const enabled = space.link.sentence_enabled;
  const [toggling, setToggling] = useState(false);
  const [progress, setProgress] = useState({});
  const [view, setView] = useState(() => pref('view', 'type'));
  const [level, setLevel] = useState(() => pref('level', 'IM1'));
  const [groupKey, setGroupKey] = useState(() => pref('group', ''));
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState(() => pref('mode', 'see'));

  const groups = view === 'topic' ? TOPIC_GROUPS : TYPE_GROUPS;
  const group = groups.find((g) => g.key === groupKey) || groups[0];
  const list = group.levels[level] || [];
  const s = list[Math.min(idx, list.length - 1)];

  const loadProgress = () => api.get(`/api/spaces/${linkId}/sentences/progress`).then((d) => setProgress(d.progress)).catch(() => {});
  useEffect(() => { if (isTeacher || enabled) loadProgress(); }, [linkId, enabled]);
  useEffect(() => { savePref('view', view); savePref('level', level); savePref('group', group.key); savePref('mode', mode); }, [view, level, group.key, mode]);

  const toggle = async () => {
    setToggling(true);
    try {
      await api.put(`/api/spaces/${linkId}/sentences`, { enabled: !enabled });
      await reload();
    } finally {
      setToggling(false);
    }
  };

  const choose = (patch) => {
    if (patch.view) setView(patch.view);
    if (patch.level) setLevel(patch.level);
    if (patch.group !== undefined) setGroupKey(patch.group);
    setIdx(patch.idx ?? 0);
  };
  const goNext = () => {
    if (idx < list.length - 1) return setIdx(idx + 1);
    const gi = groups.findIndex((g) => g.key === group.key);
    const ng = groups[(gi + 1) % groups.length];
    setGroupKey(ng.key);
    setIdx(0);
  };
  const goPrev = () => {
    if (idx > 0) return setIdx(idx - 1);
    const gi = groups.findIndex((g) => g.key === group.key);
    const pg = groups[(gi - 1 + groups.length) % groups.length];
    setGroupKey(pg.key);
    setIdx(pg.levels[level].length - 1);
  };

  const done = (g) => g.levels[level].filter((x) => progress[x.id]?.best >= 80).length;
  const stats = useMemo(() => {
    const vals = Object.values(progress);
    if (!vals.length) return null;
    return { count: vals.length, avg: Math.round(vals.reduce((a, v) => a + v.best, 0) / vals.length), tries: vals.reduce((a, v) => a + v.tries, 0) };
  }, [progress]);

  return (
    <div className="sent">
      {isTeacher && (
        <div className={`card mock-gate ${enabled ? 'on' : ''}`}>
          <div className="grow">
            <h3>{enabled ? '학생이 문장 연습을 할 수 있어요' : '문장 연습이 잠겨 있어요'}</h3>
            <p className="muted small">
              {enabled
                ? `${space.student.name} 학생 계정의 문장 연습 탭이 열려 있어요.`
                : `열어 주기 전까지 ${space.student.name} 학생에게는 🔒 표시만 보여요. 선생님은 미리 연습해 볼 수 있어요.`}
              {stats && ` · 학생 기록: ${stats.count}문장 연습, 평균 최고점 ${stats.avg}점, 총 ${stats.tries}회`}
            </p>
          </div>
          <button className={`switch ${enabled ? 'on' : ''}`} role="switch" aria-checked={enabled} disabled={toggling} onClick={toggle}>
            <i />
            <span>{enabled ? '열림' : '잠김'}</span>
          </button>
        </div>
      )}

      {!isTeacher && !enabled ? (
        <div className="card mock-locked">
          <div className="lock">🔒</div>
          <h3>문장 연습이 아직 잠겨 있어요</h3>
          <p className="muted">{space.teacher.name} 선생님이 열어 주시면 여기서 OPIc에 쓸 문장을 유형별·주제별로 한 문장씩 연습할 수 있어요.</p>
        </div>
      ) : (
        <div className="sent-body">
          <aside className="sent-side">
            <div className="seg full">
              <button className={view === 'type' ? 'on' : ''} onClick={() => choose({ view: 'type', group: TYPE_GROUPS[0].key })}>문장 유형별</button>
              <button className={view === 'topic' ? 'on' : ''} onClick={() => choose({ view: 'topic', group: TOPIC_GROUPS[0].key })}>주제별</button>
            </div>
            <div className="sent-levels">
              {SENTENCE_LEVELS.map((lv) => (
                <button key={lv} className={`lv-btn ${lv === level ? 'on' : ''}`} onClick={() => choose({ level: lv, group: group.key })} title={LEVEL_HINT[lv]}>{lv}</button>
              ))}
            </div>
            <p className="muted small sent-lvhint">{level} · {LEVEL_HINT[level]}</p>
            <div className="sent-groups">
              {groups.map((g) => {
                const n = done(g);
                const total = g.levels[level].length;
                return (
                  <button key={g.key} className={`sent-group ${g.key === group.key ? 'on' : ''}`} onClick={() => choose({ group: g.key })}>
                    <span className="sg-icon">{g.icon}</span>
                    <span className="grow">{g.title}</span>
                    <span className={`sg-count ${n === total ? 'full' : ''}`}>{n}/{total}</span>
                  </button>
                );
              })}
            </div>
            <p className="muted small">80점 이상 받은 문장을 완료로 세요.</p>
          </aside>

          {s && (
            <SentencePractice
              key={`${s.id}`}
              linkId={linkId}
              isTeacher={isTeacher}
              group={group}
              s={s}
              n={Math.min(idx, list.length - 1) + 1}
              total={list.length}
              level={level}
              mode={mode}
              setMode={setMode}
              best={progress[s.id]}
              onSaved={loadProgress}
              onPrev={goPrev}
              onNext={goNext}
              onPick={setIdx}
              list={list}
              progress={progress}
            />
          )}
        </div>
      )}
    </div>
  );
}

function SentencePractice({ linkId, isTeacher, group, s, n, total, level, mode, setMode, best, onSaved, onPrev, onNext, onPick, list, progress }) {
  const ai = useAi();
  const cap = useSpeechCapture();
  const [heard, setHeard] = useState('');
  const [result, setResult] = useState(null);
  const [reveal, setReveal] = useState(false);
  const [fb, setFb] = useState(null);
  const [fbBusy, setFbBusy] = useState(false);
  const [fbError, setFbError] = useState('');
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => { setResult(null); setHeard(''); setFb(null); setFbError(''); setReveal(false); setMsg(''); }, [mode]);

  const say = (text, rate) => speakOnce(text, { rate });
  const showEn = mode === 'see' || reveal || !!result;

  const save = (score) => {
    if (isTeacher) return;
    api.post(`/api/spaces/${linkId}/sentences/progress`, { id: s.id, score }).then(onSaved).catch(() => {});
  };

  const askAi = async (text) => {
    setFbBusy(true);
    setFbError('');
    try {
      const d = await api.post(`/api/spaces/${linkId}/sentences/feedback`, { id: s.id, heard: text, mode: mode === 'ko' ? 'ko' : 'repeat' });
      setFb(d.feedback);
      // 한국어 보고 말하기는 표현이 달라도 되므로 AI 점수로 기록한다.
      if (mode === 'ko') save(d.feedback.score);
    } catch (e) {
      setFbError(e.message);
    } finally {
      setFbBusy(false);
    }
  };

  const evaluate = (text) => {
    setFb(null);
    setFbError('');
    if (!text.trim()) { setMsg('말한 내용이 인식되지 않았어요. 마이크 가까이에서 또박또박 다시 말해 보세요.'); return; }
    setMsg('');
    const r = compare(s.en, text);
    setHeard(text);
    setResult(r);
    if (mode !== 'ko' || !ai.chat) save(r.score);
    if (ai.chat) askAi(text);
  };

  const mic = () => (cap.listening ? cap.stop() : cap.start(evaluate));
  const voiceOK = cap.stt.mode !== 'none';
  const sentScore = mode === 'ko' && fb ? fb.score : result?.score;

  return (
    <section className="sent-main">
      <div className="card sent-card">
        <div className="sent-head">
          <span className="sg-icon">{group.icon}</span>
          <b>{group.title}</b>
          <span className="pill">{level}</span>
          <span className="grow" />
          <span className="muted small">{n} / {total}</span>
        </div>
        {group.tip && <p className="muted small sent-tip">💡 {group.tip}</p>}

        <div className="seg mini sent-modes">
          {MODES.map((m) => <button key={m.id} className={m.id === mode ? 'on' : ''} onClick={() => setMode(m.id)}>{m.label}</button>)}
        </div>
        <p className="muted small">{MODES.find((m) => m.id === mode).hint}</p>

        <div className="sent-text">
          <p className="sent-ko">{s.ko}</p>
          {showEn ? (
            result ? (
              <p className="sent-en marked">
                {result.words.map((w, i) => (
                  <span key={i}><span className={`w ${w.state}`} title={w.state === 'unclear' ? `"${w.heard.join(' ')}"(으)로 들렸어요` : w.state === 'missing' ? '빠뜨린 단어' : ''}>{w.text}</span>{' '}</span>
                ))}
              </p>
            ) : <p className="sent-en">{s.en}</p>
          ) : (
            <button className="btn ghost sm sent-reveal" onClick={() => setReveal(true)}>🙈 영어 문장 보기</button>
          )}
        </div>

        <div className="sent-actions">
          {!typing && voiceOK && (
            <button className={`mic big ${cap.listening ? 'on' : ''}`} disabled={cap.busy} onClick={mic}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12z" /></svg>
              {cap.listening ? '다 말했어요' : result ? '다시 말하기' : '말하기'}
            </button>
          )}
          {mode !== 'ko' || showEn ? (
            <>
              <button className="btn soft sm" onClick={() => say(s.en)}>🔊 듣기</button>
              <button className="btn ghost sm" onClick={() => say(s.en, 0.7)}>🐢 천천히</button>
            </>
          ) : null}
          {voiceOK && <button className="btn ghost sm" onClick={() => setTyping(!typing)}>{typing ? '🎤 말로' : '⌨️ 타이핑'}</button>}
        </div>
        {cap.listening && (cap.stt.record
          ? <p className="live rec">● 녹음 중 · 다 말했으면 버튼을 눌러 주세요{cap.status?.type === 'progress' ? ` · ${progressText(cap.status)}` : ''}</p>
          : <p className="live">{cap.interim || '듣고 있어요… 문장을 말해 보세요.'}</p>)}
        {cap.busy && <p className="live ai">{cap.stt.mode === 'local' ? progressText(cap.status) : '✨ 받아 적는 중…'}</p>}
        {!cap.listening && !cap.busy && <SttSwitch stt={cap.stt} />}
        {(typing || !voiceOK) && (
          <div className="pr-typing">
            {!voiceOK && <p className="muted small">이 브라우저는 음성 인식·녹음을 지원하지 않아요. 타이핑으로 연습해 보세요.</p>}
            <textarea rows={2} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="영어로 적어 보세요." />
            <button className="btn primary sm" disabled={!typed.trim()} onClick={() => evaluate(typed)}>확인하기</button>
          </div>
        )}
        {(msg || cap.error) && <p className="error small">{msg || cap.error}</p>}

        <div className="sent-nav">
          <button className="btn ghost sm" onClick={onPrev}>← 이전</button>
          <div className="sent-dots">
            {list.map((x, i) => (
              <button key={x.id} className={`dot ${i === n - 1 ? 'on' : ''} ${scoreClass(progress[x.id]?.best)}`} onClick={() => onPick(i)} title={progress[x.id] ? `최고 ${progress[x.id].best}점 · ${progress[x.id].tries}회` : '아직 연습 안 함'}>{i + 1}</button>
            ))}
          </div>
          <button className="btn primary sm" onClick={onNext}>다음 →</button>
        </div>
        {best && <p className="muted small center">{isTeacher ? '학생 ' : '내 '}최고 {best.best}점 · {best.tries}회 연습</p>}
      </div>

      {result && (
        <div className="card sent-result">
          <div className="sr-top">
            <div className={`pres-score ${scoreClass(sentScore)}`}>{sentScore ?? '-'}<small>{sentScore != null ? '점' : ''}</small></div>
            <div className="grow">
              <p className="muted small">{mode === 'ko' && fb ? 'AI가 뜻·문법을 보고 매긴 점수' : '목표 문장과 단어를 비교한 점수'}</p>
              <p className="sr-heard"><b>들린 말</b> {heard}</p>
              {mode !== 'ko' && result.missed + result.unclear > 0 && (
                <p className="small"><span className="w missing">빠짐 {result.missed}</span> <span className="w unclear">다르게 들림 {result.unclear}</span></p>
              )}
            </div>
          </div>

          {ai.chat && (
            <div className="sr-ai">
              {fbBusy && <div className="ai-loading"><span className="spin" />AI가 피드백을 쓰고 있어요…</div>}
              {fbError && <p className="error small">AI 피드백 실패: {fbError} <button className="btn ghost xs" onClick={() => askAi(heard)}>다시</button></p>}
              {fb && (
                <>
                  <p className="sr-summary">✨ {fb.summary}</p>
                  {fb.good && <p className="sr-good">👍 {fb.good}</p>}
                  {fb.fixes.length > 0 && (
                    <ul className="sr-fixes">
                      {fb.fixes.map((f, i) => (
                        <li key={i}>{f.part && <del>{f.part}</del>}{f.part && ' → '}<ins>{f.fix}</ins><span className="muted small"> {f.why}</span></li>
                      ))}
                    </ul>
                  )}
                  {fb.pronounce.length > 0 && (
                    <div className="sr-pron">
                      <b>발음 확인</b>
                      {fb.pronounce.map((p, i) => (
                        <button key={i} className="pron-chip" onClick={() => say(p.word, 0.7)} title="눌러서 듣기">🔊 <b>{p.word}</b> <span>{p.tip}</span></button>
                      ))}
                    </div>
                  )}
                  {fb.level_up && (
                    <div className="sr-up">
                      <b>한 단계 높여 말하기</b>
                      <p>{fb.level_up} <button className="btn ghost xs" onClick={() => say(fb.level_up)}>🔊</button></p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
          {!ai.chat && hasKoreanSpeech && <p className="muted small">음성 인식으로 확인하는 방식이라, 주변이 시끄럽거나 너무 빠르게 말하면 맞게 말해도 다르게 들릴 수 있어요.</p>}
        </div>
      )}
    </section>
  );
}
