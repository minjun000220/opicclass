import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { SURVEY_PARTS, MULTI_PART_IDS, REQUIRED_MULTI_COUNT, SELF_ASSESSMENT, RECOMMENDED_PRESETS } from '@shared/survey.js';

const EMPTY = { answers: {}, selfLevel: null, targetGrade: '', notes: '' };
const GRADES = ['NL', 'NM', 'NH', 'IL', 'IM1', 'IM2', 'IM3', 'IH', 'AL'];

export default function SurveyTab({ linkId, isTeacher, onTopicsCreated }) {
  const nav = useNavigate();
  const [survey, setSurvey] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/api/spaces/${linkId}/survey`).then((d) => {
      setSurvey({ ...EMPTY, ...(d.survey || {}) });
      setUpdatedAt(d.updated_at);
    });
  }, [linkId]);

  if (!survey) return <div className="loading">불러오는 중…</div>;

  const update = (patch) => { if (!isTeacher) return; setSurvey({ ...survey, ...patch }); setDirty(true); setMsg(''); };
  const answers = survey.answers;
  const setAnswer = (part, value) => update({ answers: { ...answers, [part]: value } });
  const toggleMulti = (part, id) => {
    const cur = answers[part] || [];
    setAnswer(part, cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  };
  const multiCount = MULTI_PART_IDS.reduce((n, p) => n + (answers[p]?.length || 0), 0);
  const singlesDone = SURVEY_PARTS.filter((p) => p.type === 'single').every((p) => answers[p.id]);
  const minsOk = SURVEY_PARTS.filter((p) => p.type === 'multi').every((p) => (answers[p.id]?.length || 0) >= (p.min || 0));
  const complete = singlesDone && minsOk && multiCount >= REQUIRED_MULTI_COUNT;

  const save = async () => {
    await api.put(`/api/spaces/${linkId}/survey`, { survey });
    setDirty(false);
    setUpdatedAt(new Date().toISOString());
    setMsg('저장했어요.');
  };

  const applyPreset = (p) => {
    if (multiCount && !confirm(`현재 선택을 “${p.name}”으로 바꿀까요?`)) return;
    update({ answers: { ...p.answers } });
  };

  const makeTopics = async () => {
    if (busy) return;
    setBusy(true);
    try { await doMakeTopics(); } finally { setBusy(false); }
  };
  const doMakeTopics = async () => {
    const keys = ['intro'];
    if (answers.residence) keys.push('home');
    MULTI_PART_IDS.forEach((p) => (answers[p] || []).forEach((id) => keys.push(id)));
    
    if (dirty) await save();
    const d = await api.post(`/api/spaces/${linkId}/topics`, { templateKeys: keys, withQuestions: true });
    await onTopicsCreated();
    setMsg(d.ids.length ? `${d.ids.length}개 주제 폴더를 만들었어요. 문제는 숨김 상태이니 학생에게 보여 줄 문제를 공개해 주세요.` : '이미 모든 주제가 만들어져 있어요.');
    if (d.ids.length) nav(`/space/${linkId}?t=${d.ids[0]}`);
  };

  return (
    <div className={`survey ${isTeacher ? '' : 'readonly'}`}>
      <div className="survey-main">
        {!isTeacher && <div className="card notice">설문 항목은 선생님이 정해 줘요. 시험 볼 때 아래와 같이 선택하세요.</div>}
        {isTeacher && <div className="card preset-card">
          <div>
            <h3>추천 조합</h3>
            <p className="muted small">답변 소재를 서로 돌려 쓸 수 있는 항목들로 미리 골라 둔 조합이에요.</p>
          </div>
          <div className="preset-list">
            {RECOMMENDED_PRESETS.map((p) => (
              <button key={p.id} className="preset" onClick={() => applyPreset(p)}>
                <b>{p.name}</b>
                <span>{p.note}</span>
              </button>
            ))}
          </div>
        </div>}

        {SURVEY_PARTS.map((part) => {
          const sel = answers[part.id];
          const count = part.type === 'multi' ? sel?.length || 0 : 0;
          return (
            <section className="card survey-part" key={part.id}>
              <div className="sp-head">
                <h3>{part.title}</h3>
                {part.type === 'multi' ? (
                  <span className={`pill ${count >= (part.min || 0) ? 'ok' : ''}`}>{count}개 선택 · 최소 {part.min}</span>
                ) : (
                  <span className={`pill ${sel ? 'ok' : ''}`}>하나 선택</span>
                )}
              </div>
              <div className="picks">
                {part.options.map((o) => {
                  const on = part.type === 'multi' ? sel?.includes(o.id) : sel === o.id;
                  return (
                    <button
                      key={o.id}
                      className={`pick ${on ? 'on' : ''}`}
                      onClick={() => (part.type === 'multi' ? toggleMulti(part.id, o.id) : setAnswer(part.id, o.id))}
                    >
                      {part.type === 'multi' && <span className="box">{on ? '✓' : ''}</span>}
                      {o.ko}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        <section className="card survey-part">
          <div className="sp-head"><h3>Self Assessment (난이도 선택)</h3></div>
          <div className="levels">
            {SELF_ASSESSMENT.map((s) => (
              <button key={s.level} className={`level-opt ${survey.selfLevel === s.level ? 'on' : ''}`} onClick={() => update({ selfLevel: s.level })}>
                <span className={`lv lv${s.level}`}>Lv.{s.level}</span>
                <span>{s.desc}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <aside className="survey-side">
        <div className="card sticky">
          <h3>설문 요약</h3>
          <div className="meter">
            <div className="meter-top">
              <span>4~7번 선택 합계</span>
              <b className={multiCount >= REQUIRED_MULTI_COUNT ? 'ok' : ''}>{multiCount} / {REQUIRED_MULTI_COUNT}</b>
            </div>
            <div className="progress"><i style={{ width: `${Math.min(100, (multiCount / REQUIRED_MULTI_COUNT) * 100)}%` }} /></div>
          </div>
          <ul className="checklist">
            <li className={singlesDone ? 'ok' : ''}>1~3번 단일 선택 완료</li>
            <li className={minsOk ? 'ok' : ''}>항목별 최소 개수 충족</li>
            <li className={multiCount >= REQUIRED_MULTI_COUNT ? 'ok' : ''}>12개 이상 선택</li>
            <li className={survey.selfLevel ? 'ok' : ''}>난이도 {survey.selfLevel ? `Lv.${survey.selfLevel}` : '미선택'}</li>
          </ul>
          <label>목표 등급
            <select disabled={!isTeacher} value={survey.targetGrade} onChange={(e) => update({ targetGrade: e.target.value })}>
              <option value="">선택</option>
              {GRADES.map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <label>전략 메모
            <textarea readOnly={!isTeacher} rows={5} value={survey.notes} onChange={(e) => update({ notes: e.target.value })} placeholder="예: 공연·콘서트는 같은 소재로 묶기, 7~8번 질문 이후 난이도 유지" />
          </label>
          {isTeacher && <button className="btn primary block" onClick={save} disabled={!dirty}>{dirty ? '저장하기' : '저장됨'}</button>}
          {isTeacher && (
            <button className="btn soft block" onClick={makeTopics} disabled={busy || !multiCount}>
              {busy ? '만드는 중…' : '선택 항목으로 주제 폴더 만들기'}
            </button>
          )}
          {msg && <p className="success small">{msg}</p>}
          {!complete && isTeacher && <p className="muted small">설문을 모두 채우면 시험 당일 선택할 항목이 완성돼요.</p>}
          {updatedAt && <p className="muted small">마지막 저장: {new Date(updatedAt.replace(' ', 'T') + (updatedAt.includes('Z') ? '' : 'Z')).toLocaleString('ko-KR')}</p>}
        </div>
      </aside>
    </div>
  );
}
