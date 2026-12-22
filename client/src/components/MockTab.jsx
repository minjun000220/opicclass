import { useEffect, useRef, useState } from 'react';
import ProfReport, { printReport } from './ProfReport.jsx';
import { api } from '../lib/api.js';
import { speakOnce, makeRecognizer, speechSupported } from '../lib/speech.js';
import { startMock, finishMock, roughGrade, examLength, MOCK_TOTAL, MOCK_SECONDS, MOCK_TYPE_LABEL, GRADES } from '@shared/mock.js';
import { SELF_ASSESSMENT, MULTI_PART_IDS, findOption } from '@shared/survey.js';
import { hasPastQuestions } from '@shared/bank.js';
import { useAi, startRecording } from '../lib/ai.js';
import { useStt, transcribeWith, preloadLocal, fallbackToLocal, progressText, srText, joinHeard, collapseRepeats } from '../lib/stt.js';
import SttSwitch from './SttSwitch.jsx';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;
const wc = (t) => (t.match(/[A-Za-z']+/g) || []).length;
const dateText = (d) => new Date(String(d).replace(' ', 'T') + (String(d).includes('Z') || String(d).includes('+') ? '' : 'Z')).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

const TIPS = {
  intro: '자기소개는 채점에 거의 반영되지 않아요. 1분 이내로 짧게, 긴장 풀기용으로.',
  describe: '묘사: 위치 → 생김새 → 특징 → 내 느낌 순서로. 형용사를 다양하게.',
  routine: '루틴: First / After that / Finally 같은 연결어로 순서를 분명하게.',
  experience: '경험: 언제·어디서·누구와 → 사건 → 결말과 느낀 점. 과거 시제를 일관되게.',
  compare: '비교: 과거 vs 현재를 구체적인 예시 2개 이상으로 대조.',
  issue: '이슈: 문제 제기 → 원인 → 영향 → 내 의견/해결책.',
  rp_ask: '질문하기: 인사 + 상황 설명 + 질문 3~4개 + 마무리 인사.',
  rp_solve: '문제 해결: 상황 설명 → 대안 2~3개 제시 → 사과/감사로 마무리.',
  rp_exp: '관련 경험: 롤플레이와 비슷한 실제 경험을 과거 시제로.',
  ask_ava: '면접관에게 질문: 의문사를 다양하게 (what, where, how often…) 3~4개.',
};

export default function MockTab({ linkId, space, isTeacher, reload }) {
  const enabled = space.link.mock_enabled;
  const storeKey = `oig.mock.run.${linkId}.${isTeacher ? 't' : 's'}`;
  const [run, setRun] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storeKey) || 'null'); } catch { return null; }
  });
  const [survey, setSurvey] = useState(null);
  const [attempts, setAttempts] = useState(null);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    api.get(`/api/spaces/${linkId}/survey`).then((d) => setSurvey(d.survey || {}));
    loadAttempts();
  }, [linkId]);
  useEffect(() => {
    if (run) localStorage.setItem(storeKey, JSON.stringify(run));
    else localStorage.removeItem(storeKey);
  }, [run, storeKey]);

  const loadAttempts = () => api.get(`/api/spaces/${linkId}/mock/attempts`).then((d) => setAttempts(d.attempts));

  const toggle = async () => {
    setToggling(true);
    try {
      await api.put(`/api/spaces/${linkId}/mock`, { enabled: !enabled });
      await reload();
    } finally {
      setToggling(false);
    }
  };

  // 학생이 진행 중이던 시험은 강사가 잠가도 결과까지는 볼 수 있게 둔다.
  if (run) {
    return (
      <MockRunner
        linkId={linkId}
        run={run}
        setRun={setRun}
        preview={isTeacher}
        studentName={space.student.name}
        onSaved={loadAttempts}
      />
    );
  }

  if (!survey) return <div className="loading">불러오는 중…</div>;

  const picked = MULTI_PART_IDS.flatMap((p) => survey.answers?.[p] || []);
  const pastTopics = picked.filter(hasPastQuestions).map((id) => findOption(id)?.ko).filter(Boolean);

  return (
    <div className="mock">
      {isTeacher && (
        <div className={`card mock-gate ${enabled ? 'on' : ''}`}>
          <div className="grow">
            <h3>{enabled ? '학생이 모의고사를 볼 수 있어요' : '모의고사가 잠겨 있어요'}</h3>
            <p className="muted small">
              {enabled
                ? `${space.student.name} 학생 계정의 모의고사 탭이 열려 있어요. 응시하면 아래에 기록이 남아요.`
                : `열어 주기 전까지 ${space.student.name} 학생에게는 🔒 표시만 보여요.`}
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
          <h3>모의고사가 아직 잠겨 있어요</h3>
          <p className="muted">{space.teacher.name} 선생님이 열어 주시면 여기서 실전처럼 15문항 모의고사를 볼 수 있어요.</p>
        </div>
      ) : (
        <StartCard
          survey={survey}
          pastTopics={pastTopics}
          isTeacher={isTeacher}
          onStart={(opts) => setRun(newRun(linkId, survey, opts))}
        />
      )}

      <AttemptList linkId={linkId} attempts={attempts} isTeacher={isTeacher} studentName={space.student.name} onReload={loadAttempts} onDelete={async (id) => {
        if (!confirm('이 응시 기록을 지울까요?')) return;
        await api.del(`/api/mock/attempts/${id}`);
        loadAttempts();
      }} />
    </div>
  );
}

function recentKey(linkId) { return `oig.mock.recent.${linkId}`; }

function newRun(linkId, survey, { level, mode }) {
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem(recentKey(linkId)) || '[]'); } catch { /* 없음 */ }
  const { qs, ctx } = startMock({ survey, level, recent });
  return {
    level, mode, qs, ctx, i: 0, step: 'exam', adj: 0, total: examLength(level),
    answers: Array(MOCK_TOTAL).fill(''), secs: Array(MOCK_TOTAL).fill(0), heard: Array(MOCK_TOTAL).fill(0), shown: Array(MOCK_TOTAL).fill(false),
    left: MOCK_SECONDS, saved: false,
    showQ: mode === 'practice', showA: localStorage.getItem('oig.mock.showA') !== '0',
  };
}

function StartCard({ survey, pastTopics, isTeacher, onStart }) {
  const [level, setLevel] = useState(survey.selfLevel || 4);
  const [mode, setMode] = useState('real');
  return (
    <div className="card mock-start">
      <div className="mock-hero">
        <div>
          <h2>OPIc 모의고사</h2>
          <p className="muted">
            {level <= 2
              ? '난이도 1~2는 실제 시험처럼 12문항이에요. 묘사·루틴·질문하기만 나오고 경험·비교·이슈 문제는 없어요.'
              : (level >= 5 ? '자기소개 → 설문 주제 → 돌발 → 롤플레이 → 14번 비교 → 15번 사회적 이슈, 15문항이에요.' : '자기소개 → 설문 주제 → 돌발 → 롤플레이 → 14번 비교 → 15번 면접관에게 질문하기, 15문항이에요.')}
            {' '}제한 시간 40분, 문제는 선생님이 정리한 기출에서 매번 다르게 나와요.
          </p>
        </div>
        <ol className="mock-flow">
          {(level <= 2
            ? [['1', '자기소개'], ['2–7', '설문 묘사·루틴'], ['8–9', '돌발 묘사·루틴'], ['10', '롤플 질문하기'], ['11', '묘사·루틴'], ['12', '면접관에게 질문']]
            : [['1', '자기소개'], ['2–7', '설문 주제'], ['8–10', '돌발'], ['11–13', '롤플레이'], ['14', '비교'], ['15', level >= 5 ? '사회적 이슈' : '면접관에게 질문']]
          ).map(([n, t]) => <li key={n}><b>{n}</b>{t}</li>)}
        </ol>
      </div>

      <div className="mock-topics">
        <h4>출제 설문 주제</h4>
        {pastTopics.length ? (
          <div className="picks">{['집/거주지', ...pastTopics].map((t) => <span className="pick on static" key={t}>{t}</span>)}</div>
        ) : (
          <p className="muted small">설문 전략에 기출 주제가 아직 선택되지 않아서, 집/거주지와 기출 설문 주제 중에서 무작위로 나와요.</p>
        )}
      </div>

      <div>
        <h4>Self Assessment 난이도</h4>
        <div className="mock-levels">
          {SELF_ASSESSMENT.map((s) => (
            <button key={s.level} className={`level-chip ${level === s.level ? 'on' : ''}`} onClick={() => setLevel(s.level)} title={s.desc}>
              Lv.{s.level}
            </button>
          ))}
        </div>
        <p className="muted small">{SELF_ASSESSMENT.find((s) => s.level === level)?.desc}</p>
      </div>

      <div className="mock-mode">
        <h4>모드</h4>
        <div className="seg">
          <button className={mode === 'real' ? 'on' : ''} onClick={() => setMode('real')}>실전 · 듣기만</button>
          <button className={mode === 'practice' ? 'on' : ''} onClick={() => setMode('practice')}>연습 · 텍스트·팁 표시</button>
        </div>
      </div>

      {!speechSupported && <p className="error small">이 브라우저는 음성 읽기를 지원하지 않아 질문이 글자로 보여요.</p>}
      <button className="btn primary mock-go" onClick={() => onStart({ level, mode })}>
        {isTeacher ? '미리 풀어 보기 (기록 안 남음)' : '모의고사 시작'}
      </button>
    </div>
  );
}

function MockRunner({ linkId, run, setRun, preview, studentName, onSaved }) {
  const update = (patch) => setRun((r) => (r ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r));

  if (run.step === 'adjust') {
    const choose = (adj) => {
      const lv = Math.max(1, Math.min(6, run.level + adj));
      const rest = finishMock(run.ctx, lv);
      update({ qs: [...run.qs.slice(0, 7), ...rest], adj, step: 'exam', i: 7 });
    };
    return (
      <div className="card mock-adjust">
        <h2>난이도 재조정</h2>
        <p className="muted">실제 시험처럼 7번 이후 남은 문제의 난이도를 다시 고를 수 있어요.</p>
        <div className="row">
          <button className="btn ghost" onClick={() => choose(-1)}>쉬운 질문</button>
          <button className="btn primary" onClick={() => choose(0)}>비슷한 질문</button>
          <button className="btn ghost" onClick={() => choose(1)}>어려운 질문</button>
        </div>
      </div>
    );
  }

  if (run.step === 'result') {
    return <MockResult linkId={linkId} run={run} preview={preview} studentName={studentName} update={update} onSaved={onSaved} onClose={() => setRun(null)} />;
  }

  return <ExamScreen run={run} update={update} />;
}

function ExamScreen({ run, update }) {
  const q = run.qs[run.i];
  const practice = run.mode === 'practice';
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const recRef = useRef(null);
  const stopSpeak = useRef(() => {});
  // 음성 인식: 브라우저 인식, 또는 녹음 → 받아 적기(기기 내장 인식 / 서버 AI)
  const stt = useStt();
  const useWhisper = stt.record;
  const [sttStatus, setSttStatus] = useState(null);
  const aiRec = useRef(null);
  const [transcribing, setTranscribing] = useState(0);
  const [micError, setMicError] = useState('');
  const total = run.i < 7 ? run.total || MOCK_TOTAL : run.qs.length;

  // 타이머: 전체 남은 시간 + 문항별 경과
  useEffect(() => {
    const t = setInterval(() => {
      update((r) => {
        const secs = [...r.secs];
        secs[r.i]++;
        const left = r.left - 1;
        return left <= 0 ? { secs, left: 0, step: 'result' } : { secs, left };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => () => { stopSpeak.current(); recRef.current?.abort?.(); aiRec.current?.cancel(); }, []);
  useEffect(() => { setPartial(''); setConfirmEnd(false); }, [run.i]);

  const play = () => {
    stopListening();
    update((r) => { const heard = [...r.heard]; heard[r.i]++; return { heard }; });
    setSpeaking(true);
    stopSpeak.current = speakOnce(q.q, {
      onEnd: (ok) => {
        setSpeaking(false);
        if (!ok) update((r) => { const shown = [...r.shown]; shown[r.i] = true; return { shown }; });
      },
    });
  };

  const setAnswer = (text) => update((r) => { const answers = [...r.answers]; answers[r.i] = text; return { answers }; });

  // AI 녹음: 녹음을 시작한 문항에 받아 적은 내용을 붙인다 (다음 문항으로 넘어가도 안전).
  const stopWhisper = async () => {
    const r = aiRec.current;
    aiRec.current = null;
    setListening(false);
    if (!r) return;
    const blob = await r.stop();
    setTranscribing((n) => n + 1);
    try {
      const text = collapseRepeats(await transcribeWith(stt.mode, blob, { onProgress: setSttStatus }));
      if (text) update((st) => { const answers = [...st.answers]; answers[r.idx] = `${answers[r.idx].trim()} ${text}`.trim(); return { answers }; });
    } catch (e) {
      setMicError(stt.mode === 'local' ? `기기 내장 인식에 실패했어요: ${e.message}` : e.message);
    } finally {
      setTranscribing((n) => n - 1);
      setSttStatus(null);
    }
  };
  const stopListening = () => { if (aiRec.current) stopWhisper(); else recRef.current?.stop(); };
  const toggleMic = async () => {
    if (listening) return stopListening();
    stopSpeak.current();
    setMicError('');
    if (useWhisper) {
      try {
        aiRec.current = { ...(await startRecording()), idx: run.i };
        setListening(true);
        if (stt.mode === 'local') preloadLocal(setSttStatus);
      } catch {
        setMicError('마이크를 켜지 못했어요. 브라우저 설정에서 마이크를 허용해 주세요.');
      }
      return;
    }
    const rec = makeRecognizer();
    if (!rec) return;
    recRef.current = rec;
    // 말하기 시작할 때의 답변에, 이번 인식 결과(목록 전체에서 다시 만든 것)를 이어 붙인다.
    // 같은 문장이 여러 번 찍히지 않게 결과를 매번 새로 만든다.
    const idx = run.i;
    const base = run.answers[idx];
    let final = '';
    const put = (text) => update((r) => { const answers = [...r.answers]; answers[idx] = joinHeard(base, text); return { answers }; });
    rec.onresult = (e) => {
      const r = srText(e.results);
      if (r.final !== final) { final = r.final; put(final); }
      setPartial(r.interim);
    };
    rec.onend = () => { setListening(false); setPartial(''); if (final) put(collapseRepeats(final)); };
    rec.onerror = (e) => {
      setListening(false);
      setPartial('');
      if (['service-not-allowed', 'network', 'language-not-supported'].includes(e.error) && fallbackToLocal()) {
        setMicError('이 기기에서는 브라우저 음성 인식이 안 돼서 기기 내장 인식으로 바꿨어요. 다시 눌러 말해 주세요.');
      } else if (e.error === 'not-allowed') {
        setMicError('마이크 권한이 꺼져 있어요. 휴대폰·브라우저 설정에서 이 사이트의 마이크를 허용해 주세요.');
      }
    };
    rec.start();
    setListening(true);
  };

  const next = () => {
    stopSpeak.current();
    stopListening();
    if (run.i === 6) return update({ step: 'adjust' });
    if (run.i >= run.qs.length - 1) return update({ step: 'result' });
    update({ i: run.i + 1 });
  };

  const heard = run.heard[run.i];
  const canPlay = practice ? !speaking : heard === 0 && !speaking;
  const canReplay = !practice && heard === 1 && !speaking;
  // 질문/답변 글자 표시는 시험 중 언제든 켜고 끌 수 있다. (음성이 안 나오는 브라우저는 질문을 항상 보여 줌)
  const showQ = run.showQ ?? practice;
  const showA = run.showA ?? true;
  const textOn = showQ || run.shown[run.i] || !speechSupported;
  const toggleQ = () => update((r) => ({ showQ: !(r.showQ ?? r.mode === 'practice'), shown: r.shown.map(() => false) }));
  const toggleA = () => update((r) => { const v = !(r.showA ?? true); localStorage.setItem('oig.mock.showA', v ? '1' : '0'); return { showA: v }; });
  const answer = run.answers[run.i];
  const hasMic = stt.mode !== 'none';

  return (
    <div className="exam">
      <div className="exam-top">
        <div className="strip">
          {Array.from({ length: total }, (_, k) => (
            <i key={k} className={`${k < run.i ? 'done' : k === run.i ? 'now' : ''} ${k === 7 ? 'sep' : ''}`} title={`Q${k + 1}`} />
          ))}
        </div>
        <div className={`clock ${run.left < 300 ? 'low' : ''}`}>남은 시간 <b>{fmt(run.left)}</b></div>
      </div>
      <div className="view-toggles">
        <button className={`switch sm ${textOn ? 'on' : ''}`} role="switch" aria-checked={textOn} disabled={!speechSupported} onClick={toggleQ}><i /><span>질문 글자</span></button>
        <button className={`switch sm ${showA ? 'on' : ''}`} role="switch" aria-checked={showA} onClick={toggleA}><i /><span>답변 글자</span></button>
      </div>

      <div className="exam-grid">
        <section className="card booth">
          <div className="qno"><b>{run.i + 1}</b> / {total}
            {practice && <span className={`qt qt-${q.t === 'rp_exp' ? 'experience' : q.t === 'ask_ava' ? 'rp_ask' : q.t}`}>{MOCK_TYPE_LABEL[q.t]}</span>}
            {practice && q.topic && <span className="muted small"> · {q.topic}</span>}
          </div>
          <div className={`ava ${speaking ? 'talk' : ''}`} aria-hidden="true">
            <div className="face">A</div>
            <div className="bars">{Array.from({ length: 12 }, (_, k) => <i key={k} style={{ animationDelay: `${(k % 5) * 0.12}s` }} />)}</div>
          </div>
          <div className="row">
            <button className="btn primary" disabled={!canPlay} onClick={play}>{speaking ? '재생 중…' : practice && heard ? '▶ 다시 듣기' : '▶ 질문 듣기'}</button>
            {!practice && <button className="btn ghost" disabled={!canReplay} onClick={play}>다시 듣기 (1회)</button>}
          </div>
          <div className={`qtext ${textOn ? '' : 'hide'}`}>
            {textOn ? <>
              <p>{q.q}</p>
              {practice && q.ko && <p className="ko">{q.ko}</p>}
            </> : '질문 글자가 꺼져 있어요. 듣기만 하고 답해 보세요. (위의 "질문 글자"로 켤 수 있어요)'}
          </div>
        </section>

        <section className="card answer">
          <div className="answer-head">
            <h3>내 답변</h3>
            <div className="meta">
              <span>경과 <b>{fmt(run.secs[run.i])}</b></span>
              <span>단어 <b>{wc(answer)}</b></span>
              <span>권장 <b>1:30–2:00</b></span>
            </div>
          </div>
          {hasMic && (
            <div className="row">
              <button className={`mic ${listening ? 'on' : ''}`} onClick={toggleMic}>
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 15a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v7a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V22h2v-3.1A7 7 0 0 0 19 12z" /></svg>
                {listening ? (useWhisper ? '● 녹음 중… 눌러서 멈춤' : '듣는 중… 눌러서 멈춤') : '말로 답하기'}
              </button>
              <span className="muted small">
                {transcribing > 0
                  ? (stt.mode === 'local' ? progressText(sttStatus) : '✨ AI가 받아 적는 중…')
                  : listening && sttStatus?.type === 'progress' ? progressText(sttStatus)
                    : stt.mode === 'local' ? '다 말하고 멈추면 휴대폰이 받아 적어요.'
                      : useWhisper ? '✨ 다 말하고 멈추면 AI가 받아 적어요.' : '말하면 아래에 영어로 받아 적어요.'}
              </span>
            </div>
          )}
          {hasMic && !listening && !transcribing && stt.canSwitch && <SttSwitch stt={stt} />}
          {micError && <p className="error small">{micError}</p>}
          {partial && showA && <p className="partial">{partial}</p>}
          <div className={`answer-box ${showA ? '' : 'masked'}`}>
            <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={showA ? '영어로 답하세요. 말로 답하면 여기에 쌓이고, 직접 고칠 수도 있어요.' : ''} />
            {!showA && (
              <div className="answer-cover">
                <b>답변 글자가 꺼져 있어요</b>
                <span>{listening ? '듣고 있어요… ' : ''}지금까지 {wc(answer)}단어 · 위의 "답변 글자"로 켤 수 있어요</span>
              </div>
            )}
          </div>
          {practice && TIPS[q.t] && <p className="tip">{TIPS[q.t]}</p>}
          <div className="row between">
            <button className={`btn ghost ${confirmEnd ? 'danger' : ''}`} onClick={() => (confirmEnd ? update({ step: 'result' }) : setConfirmEnd(true))}>
              {confirmEnd ? '정말 종료할까요?' : '시험 종료'}
            </button>
            <button className="btn primary" onClick={next}>{run.i >= 7 && run.i >= run.qs.length - 1 ? '제출하기 →' : '다음 문항 →'}</button>
          </div>
        </section>
      </div>
    </div>
  );
}

function MockResult({ linkId, run, preview, studentName, update, onSaved, onClose }) {
  const reportRef = useRef(null);
  const [scripts, setScripts] = useState({});
  const [saveError, setSaveError] = useState('');
  const [open, setOpen] = useState(null);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const ai = useAi();
  const answers = run.answers.slice(0, run.qs.length);
  const g = roughGrade(answers);
  const used = MOCK_SECONDS - run.left;
  const report = run.ai || null;

  // 선생님이 써 둔 스크립트가 있는 문제는 결과에서 바로 비교할 수 있게
  useEffect(() => {
    api.get(`/api/spaces/${linkId}/export`).then((d) => {
      const m = {};
      d.questions.forEach((q) => { if (q.script.trim()) m[q.text.trim()] = q.script; });
      setScripts(m);
    }).catch(() => {});
  }, [linkId]);

  // 학생 응시는 한 번만 저장하고, 다음 시험에서 같은 문제가 덜 나오게 기억한다.
  useEffect(() => {
    if (run.saved) return;
    try {
      const prev = JSON.parse(localStorage.getItem(recentKey(linkId)) || '[]');
      localStorage.setItem(recentKey(linkId), JSON.stringify([...run.qs.map((q) => q.q), ...prev].slice(0, 45)));
    } catch { /* 무시 */ }
    if (preview) { update({ saved: true }); return; }
    api.post(`/api/spaces/${linkId}/mock/attempts`, {
      level: run.level + (run.adj || 0), mode: run.mode, used, grade: g.grade,
      items: run.qs.map((q, k) => ({ t: q.t, q: q.q, topic: q.topic, answer: run.answers[k], sec: run.secs[k] })),
    }).then((d) => { update({ saved: true, attemptId: d.id, finishedAt: d.created_at }); onSaved(); }).catch((e) => setSaveError(e.message));
  }, []);

  // AI 채점 (서버에 OpenAI 키가 있을 때). 학생 기록은 채점 결과도 저장돼서 선생님이 볼 수 있다.
  const requestGrade = async () => {
    setGrading(true);
    setGradeError('');
    try {
      const body = preview
        ? { level: run.level + (run.adj || 0), items: run.qs.map((q, k) => ({ t: q.t, q: q.q, answer: run.answers[k], sec: run.secs[k] })) }
        : { attemptId: run.attemptId };
      const d = await api.post(`/api/spaces/${linkId}/mock/grade`, body);
      update({ ai: d.ai });
      if (!preview) onSaved();
    } catch (e) {
      setGradeError(e.message);
    } finally {
      setGrading(false);
    }
  };
  const ready = preview ? run.saved : !!run.attemptId;
  useEffect(() => {
    if (ai.chat && ready && !report && !grading && !gradeError && answers.some((a) => a.trim())) requestGrade();
  }, [ai.chat, ready]);

  const shown = report?.grade || g.grade;
  const itemOf = (k) => report?.items?.find((x) => x.n === k + 1);

  return (
    <div className="mock-result">
      {report && <ProfReport ai={report} name={studentName} date={run.finishedAt} mode={run.mode} reportRef={reportRef} />}
      <div className="card result-head">
        {!report && <div className="grade-row">
          <div>
            <p className="muted small">{report ? '✨ AI 예상 등급' : '답변 길이로 본 참고 등급'}</p>
            <div className="big-grade">{shown}</div>
          </div>
          {grading && <div className="ai-loading"><span className="spin" />AI가 답변 {run.qs.length}개를 채점해 평가표를 만들고 있어요… (20~40초)</div>}
        </div>}
        <div className="result-stats">
          <div><b>{answers.filter((a) => a.trim()).length}/{run.qs.length}</b><span>답한 문항</span></div>
          <div><b>{g.total}</b><span>총 단어</span></div>
          <div><b>{g.avg}</b><span>문항 평균 단어</span></div>
          <div><b>{fmt(used)}</b><span>사용 시간</span></div>
        </div>
        <div className="scale">{GRADES.map((x) => <i key={x} className={x === shown ? 'hit' : ''}>{x}</i>)}</div>
        <p className="muted small">
          {report
            ? 'AI가 답변 내용(과제 수행·구성·어휘·문법·시제)을 보고 낸 예상 등급이에요. 발음과 말하기 속도는 반영되지 않아요.'
            : '이 등급은 답변 분량만 본 참고용이에요.'}
          {report ? ' 위 평가표는 인쇄하거나 PDF로 저장할 수 있어요.' : ''}
          {preview ? ' (강사 미리보기라 기록은 저장되지 않아요.)' : run.saved ? ' 응시 기록을 선생님께 보냈어요.' : ''}
        </p>
        {saveError && <p className="error small">기록 저장 실패: {saveError}</p>}
        {gradeError && <p className="error small">AI 채점 실패: {gradeError}</p>}
        <div className="row">
          <button className="btn primary" onClick={onClose}>{preview ? '닫기' : '모의고사 홈으로'}</button>
          {report && <button className="btn soft" onClick={() => printReport(reportRef.current)}>🖨 평가표 인쇄 · PDF 저장</button>}
          {ai.chat && !report && !grading && ready && <button className="btn soft" onClick={requestGrade}>✨ AI 채점 {gradeError ? '다시 ' : ''}받기</button>}
        </div>
      </div>

      <h3 className="result-title">문항별 답변</h3>
      <div className="result-list">
        {run.qs.map((q, k) => {
          const script = scripts[q.q.trim()];
          const it = itemOf(k);
          return (
            <div className="card result-item" key={k}>
              <div className="ri-head">
                <b>Q{k + 1}</b>
                <span className="pill">{MOCK_TYPE_LABEL[q.t]}</span>
                {q.topic && <span className="muted small">{q.topic}</span>}
                {it && <span className={`pill score s${it.score}`}>{it.level ? `${it.level} · ` : ''}{it.score}/5</span>}
                <span className="muted small ri-meta">{wc(run.answers[k])}단어 · {fmt(run.secs[k])}</span>
              </div>
              <p className="ri-q">{q.q}</p>
              {q.ko && <p className="ko">{q.ko}</p>}
              <div className="ri-ans">{run.answers[k].trim() || <span className="muted">(답변 없음)</span>}</div>
              {it?.comment && <p className="ai-comment">✨ {it.comment}</p>}
              {it?.cap && <p className="muted small">등급 상한 적용: {it.cap}</p>}
              {it?.better && <details className="better"><summary>AI 모범 답안 보기</summary><p>{it.better}</p></details>}
              {script && (
                <>
                  <button className="btn soft xs" onClick={() => setOpen(open === k ? null : k)}>{open === k ? '선생님 스크립트 접기' : '선생님 스크립트 보기'}</button>
                  {open === k && <div className="ri-script">{script}</div>}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AttemptList({ linkId, attempts, isTeacher, studentName, onReload, onDelete }) {
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState('');
  const reportRef = useRef(null);
  const ai = useAi();
  const regrade = async (id, again) => {
    setBusy(id);
    setErr('');
    try {
      await api.post(`/api/spaces/${linkId}/mock/grade`, { attemptId: id, regrade: again });
      await onReload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  };
  if (!attempts) return null;
  return (
    <section className="card attempts">
      <h3>{isTeacher ? `${studentName} 학생의 응시 기록` : '내 응시 기록'} <span className="count">{attempts.length}</span></h3>
      {!attempts.length && <p className="muted small">아직 응시 기록이 없어요.</p>}
      {attempts.map((a) => {
        const answered = a.items.filter((it) => it.answer.trim()).length;
        return (
          <div className="attempt" key={a.id}>
            <button className="attempt-row" onClick={() => setOpen(open === a.id ? null : a.id)}>
              <span className={`attempt-grade ${a.ai ? 'ai' : ''}`} title={a.ai ? 'AI 예상 등급' : '답변 길이로 본 참고 등급'}>{a.ai?.grade || a.grade || '–'}</span>
              <span className="grow">
                <b>{dateText(a.created_at)}</b>
                <span className="muted small"> · Lv.{a.level} · {a.mode === 'practice' ? '연습' : '실전'} · {answered}/{a.items.length}문항 · {fmt(a.used)}</span>
              </span>
              <span className="muted">{open === a.id ? '▴' : '▾'}</span>
            </button>
            {open === a.id && (
              <div className="attempt-body">
                {a.ai && <ProfReport ai={a.ai} name={studentName} date={a.created_at} mode={a.mode} reportRef={reportRef} />}
                <div className="row">
                  {a.ai && <button className="btn soft sm" onClick={() => printReport(reportRef.current)}>🖨 평가표 인쇄 · PDF 저장</button>}
                  {ai.chat && !a.ai && a.items.some((it) => it.answer.trim()) && (
                    <button className="btn soft sm" disabled={busy === a.id} onClick={() => regrade(a.id, false)}>{busy === a.id ? 'AI 채점 중…' : '✨ AI 평가표 만들기'}</button>
                  )}
                  {ai.chat && isTeacher && a.ai && !a.ai.competency && (
                    <button className="btn ghost sm" disabled={busy === a.id} onClick={() => regrade(a.id, true)}>{busy === a.id ? 'AI 채점 중…' : '✨ 새 평가표 양식으로 다시 채점'}</button>
                  )}
                </div>
                {busy === a.id && <div className="ai-loading"><span className="spin" />평가표를 만들고 있어요… (20~40초)</div>}
                {err && busy === null && <p className="error small">{err}</p>}
                {a.items.map((it, k) => (
                  <div className="attempt-q" key={k}>
                    <div className="ri-head"><b>Q{k + 1}</b><span className="pill">{MOCK_TYPE_LABEL[it.t] || it.t}</span><span className="muted small">{it.topic}</span><span className="muted small ri-meta">{wc(it.answer)}단어 · {fmt(it.sec)}</span></div>
                    <p className="ri-q">{it.q}</p>
                    <div className="ri-ans">{it.answer.trim() || <span className="muted">(답변 없음)</span>}</div>
                    {a.ai?.items?.find((x) => x.n === k + 1) && (() => {
                      const r = a.ai.items.find((x) => x.n === k + 1);
                      return (
                        <>
                          <p className="ai-comment">✨ <b>{r.level ? `${r.level} · ` : ''}{r.score}/5</b> · {r.comment}</p>
                          {r.better && <details className="better"><summary>AI 모범 답안 보기</summary><p>{r.better}</p></details>}
                        </>
                      );
                    })()}
                  </div>
                ))}
                {isTeacher && <button className="btn ghost sm danger" onClick={() => onDelete(a.id)}>기록 삭제</button>}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
