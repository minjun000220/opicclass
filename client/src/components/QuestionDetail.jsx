import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { QTYPES } from '@shared/qtypes.js';
import { useSpeaker } from '../lib/speech.js';
import { wordCount } from '../lib/text.js';
import { TypeBadge } from './Badges.jsx';
import SpeechBar from './SpeechBar.jsx';
import ScriptReader from './ScriptReader.jsx';
import { useAi } from '../lib/ai.js';

export default function QuestionDetail({ question, isTeacher, onClose, onSaved, onDeleted }) {
  const q = question;
  const qSpeaker = useSpeaker();
  const [hideText, setHideText] = useState(() => localStorage.getItem('oig.hideQ') === '1');
  const [mode, setMode] = useState(!q.script.trim() ? 'edit' : 'read');
  const [editMeta, setEditMeta] = useState(false);
  const [meta, setMeta] = useState({ qtype: q.qtype, text: q.text, ko: q.ko || '' });
  const [draft, setDraft] = useState({ script: q.script, memo: q.memo });
  const [saveState, setSaveState] = useState('saved');
  const timer = useRef(null);
  const pending = useRef(null);
  // AI 문법 검사 + 예상 등급 (강사 전용, 서버에 OpenAI 키가 있을 때만)
  const ai = useAi();
  const [check, setCheck] = useState(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [applied, setApplied] = useState(() => new Set());

  useEffect(() => localStorage.setItem('oig.hideQ', hideText ? '1' : '0'), [hideText]);

  const save = async (patch) => {
    setSaveState('saving');
    try {
      const d = await api.patch(`/api/questions/${q.id}`, patch);
      onSaved(d.question);
      setSaveState('saved');
      return d.question;
    } catch (e) {
      setSaveState('error');
      alert(e.message);
    }
  };

  // 스크립트 자동 저장 (입력 멈추고 1.2초 뒤)
  const change = (k) => (e) => {
    const next = { ...draft, [k]: e.target.value };
    setDraft(next);
    setSaveState('dirty');
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { pending.current = null; save(next); }, 1200);
  };
  // 화면을 떠날 때 저장 안 된 내용이 있으면 바로 저장
  useEffect(() => () => {
    clearTimeout(timer.current);
    if (pending.current) api.patch(`/api/questions/${q.id}`, pending.current).then((d) => onSaved(d.question)).catch(() => {});
  }, []);

  const runCheck = async () => {
    if (pending.current) { clearTimeout(timer.current); const p = pending.current; pending.current = null; await save(p); }
    setChecking(true);
    setCheckError('');
    setApplied(new Set());
    try {
      const d = await api.post(`/api/questions/${q.id}/check`, { script: draft.script });
      setCheck(d);
      if (d.question) onSaved(d.question);
    } catch (e) {
      setCheckError(e.message);
    } finally {
      setChecking(false);
    }
  };
  const setScript = async (script) => {
    clearTimeout(timer.current);
    pending.current = null;
    setDraft((d) => ({ ...d, script }));
    await save({ script });
  };
  const applyIssue = (i) => {
    const it = check.issues[i];
    if (!draft.script.includes(it.original)) { alert('스크립트에서 이 부분을 찾지 못했어요. 이미 고쳤을 수 있어요.'); return; }
    setScript(draft.script.replace(it.original, it.fixed));
    setApplied(new Set([...applied, i]));
  };
  const applyAll = () => {
    if (!confirm('AI 수정본으로 스크립트 전체를 바꿀까요?')) return;
    setScript(check.corrected);
    setApplied(new Set(check.issues.map((_, i) => i)));
  };

  const saveMeta = async () => {
    if (await save(meta)) setEditMeta(false);
  };
  const remove = async () => {
    if (!confirm('이 문제와 스크립트를 삭제할까요?')) return;
    await api.del(`/api/questions/${q.id}`);
    onDeleted();
  };

  return (
    <section className="detail">
      <div className="detail-head">
        <div className="qitem-badges">
          <TypeBadge type={q.qtype} />
          {isTeacher && q.ai_grade && <span className="ai-grade" title="AI 예상 등급 (이 스크립트를 유창하게 말했을 때)">예상 {q.ai_grade}</span>}
          {isTeacher && q.script_by === 'student' && <span className="by-student" title="학생이 스크립트를 고쳤어요. 선생님이 고치면 표시가 사라져요.">학생 수정</span>}
        </div>
        <span className="grow" />
        {isTeacher && (
          <button className={`vis-toggle lg ${q.visible ? 'on' : ''}`} onClick={() => save({ visible: !q.visible })} title="학생에게 보여 줄지 정해요">
            {q.visible ? '학생에게 공개 중' : '학생에게 숨김'}
          </button>
        )}
        {isTeacher && !editMeta && <button className="btn ghost xs" onClick={() => setEditMeta(true)}>문제 수정</button>}
        {isTeacher && <button className="btn ghost xs danger" onClick={remove}>삭제</button>}
        <button className="icon-btn" title="닫기" onClick={onClose}>✕</button>
      </div>

      {editMeta ? (
        <div className="card meta-edit">
          <select value={meta.qtype} onChange={(e) => setMeta({ ...meta, qtype: e.target.value })}>
            {QTYPES.map((t) => <option key={t.id} value={t.id}>{t.ko} — {t.hint || '기타'}</option>)}
          </select>
          <textarea rows={4} value={meta.text} onChange={(e) => setMeta({ ...meta, text: e.target.value })} />
          <input placeholder="한국어 요약" value={meta.ko} onChange={(e) => setMeta({ ...meta, ko: e.target.value })} />
          <div className="row end">
            <button className="btn ghost sm" onClick={() => { setMeta({ qtype: q.qtype, text: q.text, ko: q.ko || '' }); setEditMeta(false); }}>취소</button>
            <button className="btn primary sm" onClick={saveMeta}>저장</button>
          </div>
        </div>
      ) : (
        <div className={`question-box ${qSpeaker.playing ? 'speaking' : ''}`}>
          <div className="qb-top">
            <span className="qb-label">QUESTION</span>
            <label className="check sm"><input type="checkbox" checked={hideText} onChange={(e) => setHideText(e.target.checked)} /> 듣기 연습 (글자 가리기)</label>
          </div>
          <p className={`qb-text ${hideText ? 'blur' : ''}`} onClick={() => hideText && setHideText(false)}>{q.text}</p>
          {q.ko && <p className={`qb-ko ${hideText ? 'blur' : ''}`}>{q.ko}</p>}
          <div className="qb-actions">
            {qSpeaker.playing ? (
              <button className="btn primary sm" onClick={qSpeaker.stop}>■ 정지</button>
            ) : (
              <button className="btn primary sm" onClick={() => qSpeaker.play([{ key: 'q', text: q.text }])}>🔊 문제 듣기</button>
            )}
            <button className="btn soft sm" onClick={() => qSpeaker.play([{ key: 'q', text: q.text }, { key: 'q2', text: q.text }])}>두 번 듣기</button>
          </div>
        </div>
      )}

      <SpeechBar />

      <div className="script-head">
        <h3>스크립트</h3>
        {(
          <div className="seg mini">
            <button className={mode === 'read' ? 'on' : ''} onClick={() => setMode('read')}>읽기</button>
            <button className={mode === 'edit' ? 'on' : ''} onClick={() => setMode('edit')}>편집</button>
          </div>
        )}
        <span className="grow" />
        {isTeacher && ai.chat && draft.script.trim() && (
          <button className="btn soft xs ai-btn" disabled={checking} onClick={runCheck}>{checking ? '검사 중…' : '✨ 문법 검사 · 예상 등급'}</button>
        )}
        {mode === 'edit' && (
          <span className={`save-state ${saveState}`}>
            {{ saved: '저장됨', saving: '저장 중…', dirty: '입력 중…', error: '저장 실패' }[saveState]}
          </span>
        )}
      </div>

      {checking && <div className="ai-loading"><span className="spin" />AI가 스크립트를 검사하고 있어요… (5~20초)</div>}
      {checkError && <p className="error small">AI 검사 실패: {checkError}</p>}
      {check && isTeacher && (
        <div className="card ai-check">
          <div className="ac-top">
            <div>
              <p className="muted small">✨ AI 예상 등급 · 이 스크립트를 유창하게 말했을 때</p>
              <div className="ac-grade">{check.grade}</div>
            </div>
            <p className="ac-reason">{check.grade_reason}</p>
            <button className="icon-btn" title="닫기" onClick={() => setCheck(null)}>✕</button>
          </div>
          {check.issues.length ? (
            <>
              <div className="ac-head">
                <h4>고칠 곳 {check.issues.length}개</h4>
                <button className="btn primary xs" onClick={applyAll}>수정본 전체 적용</button>
              </div>
              <div className="ac-issues">
                {check.issues.map((it, i) => (
                  <div key={i} className={`ac-issue ${applied.has(i) ? 'done' : ''}`}>
                    <span className={`ac-type t-${it.type}`}>{{ grammar: '문법', word: '단어', natural: '자연스럽게' }[it.type]}</span>
                    <div className="grow">
                      <p><del>{it.original}</del> → <ins>{it.fixed}</ins></p>
                      <p className="muted small">{it.reason}</p>
                    </div>
                    <button className="btn soft xs" disabled={applied.has(i)} onClick={() => applyIssue(i)}>{applied.has(i) ? '적용됨' : '적용'}</button>
                  </div>
                ))}
              </div>
            </>
          ) : <p className="success">문법 오류가 없어요. 👍</p>}
          {check.tips.length > 0 && (
            <div className="ac-tips"><h4>등급을 올리려면</h4><ul>{check.tips.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
          )}
          <p className="muted small">AI 검사는 참고용이에요. 적용 전에 한 번 더 읽어 봐 주세요. 스크립트를 고치면 예상 등급은 다시 검사해야 해요.</p>
        </div>
      )}

      {mode === 'edit' ? (
        <div className="editor">
          <textarea
            className="script-input"
            rows={12}
            placeholder={'영어 스크립트를 입력하세요.\n문단은 빈 줄로 나누면 읽기 화면에서도 문단으로 보여요.'}
            value={draft.script}
            onChange={change('script')}
          />
          <div className="editor-foot muted small">{wordCount(draft.script)} words · 약 {Math.max(1, Math.round(wordCount(draft.script) / 130 * 60))}초 분량</div>
          {isTeacher ? (
            <>
              <label className="memo-label">메모 / 핵심 표현 (학생에게도 보여요)</label>
              <textarea rows={3} placeholder="예: 시제 주의! / 필러 표현: To be honest, ..." value={draft.memo} onChange={change('memo')} />
            </>
          ) : (
            <>
              <p className="muted small">고친 내용은 자동으로 저장되고 선생님께도 보여요.</p>
              {draft.memo.trim() && <div className="memo"><b>메모 · 핵심 표현</b><p>{draft.memo}</p></div>}
            </>
          )}
        </div>
      ) : (
        <>
          <ScriptReader script={draft.script} isTeacher={isTeacher} />
          {draft.memo.trim() && (
            <div className="memo"><b>메모 · 핵심 표현</b><p>{draft.memo}</p></div>
          )}
        </>
      )}
    </section>
  );
}
