import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { QTYPES } from '@shared/qtypes.js';
import { useSpeaker } from '../lib/speech.js';
import { wordCount } from '../lib/text.js';
import { LevelBadge, TypeBadge } from './Badges.jsx';
import SpeechBar from './SpeechBar.jsx';
import ScriptReader from './ScriptReader.jsx';

export default function QuestionDetail({ question, isTeacher, onClose, onSaved, onDeleted }) {
  const q = question;
  const qSpeaker = useSpeaker();
  const [hideText, setHideText] = useState(() => localStorage.getItem('oig.hideQ') === '1');
  const [mode, setMode] = useState(isTeacher && !q.script.trim() ? 'edit' : 'read');
  const [editMeta, setEditMeta] = useState(false);
  const [meta, setMeta] = useState({ level: q.level, qtype: q.qtype, text: q.text });
  const [draft, setDraft] = useState({ script: q.script, memo: q.memo });
  const [saveState, setSaveState] = useState('saved');
  const timer = useRef(null);
  const pending = useRef(null);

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
          <LevelBadge level={q.level} />
          <TypeBadge type={q.qtype} />
        </div>
        <span className="grow" />
        {isTeacher && !editMeta && <button className="btn ghost xs" onClick={() => setEditMeta(true)}>문제 수정</button>}
        {isTeacher && <button className="btn ghost xs danger" onClick={remove}>삭제</button>}
        <button className="icon-btn" title="닫기" onClick={onClose}>✕</button>
      </div>

      {editMeta ? (
        <div className="card meta-edit">
          <div className="row">
            <select value={meta.level} onChange={(e) => setMeta({ ...meta, level: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Lv.{n}</option>)}
            </select>
            <select value={meta.qtype} onChange={(e) => setMeta({ ...meta, qtype: e.target.value })}>
              {QTYPES.map((t) => <option key={t.id} value={t.id}>{t.ko} — {t.hint || '기타'}</option>)}
            </select>
          </div>
          <textarea rows={3} value={meta.text} onChange={(e) => setMeta({ ...meta, text: e.target.value })} />
          <div className="row end">
            <button className="btn ghost sm" onClick={() => { setMeta({ level: q.level, qtype: q.qtype, text: q.text }); setEditMeta(false); }}>취소</button>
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
        {isTeacher && (
          <div className="seg mini">
            <button className={mode === 'read' ? 'on' : ''} onClick={() => setMode('read')}>읽기</button>
            <button className={mode === 'edit' ? 'on' : ''} onClick={() => setMode('edit')}>편집</button>
          </div>
        )}
        <span className="grow" />
        {isTeacher && mode === 'edit' && (
          <span className={`save-state ${saveState}`}>
            {{ saved: '저장됨', saving: '저장 중…', dirty: '입력 중…', error: '저장 실패' }[saveState]}
          </span>
        )}
      </div>

      {isTeacher && mode === 'edit' ? (
        <div className="editor">
          <textarea
            className="script-input"
            rows={12}
            placeholder={'영어 스크립트를 입력하세요.\n문단은 빈 줄로 나누면 읽기 화면에서도 문단으로 보여요.'}
            value={draft.script}
            onChange={change('script')}
          />
          <div className="editor-foot muted small">{wordCount(draft.script)} words · 약 {Math.max(1, Math.round(wordCount(draft.script) / 130 * 60))}초 분량</div>
          <label className="memo-label">메모 / 핵심 표현 (학생에게도 보여요)</label>
          <textarea rows={3} placeholder="예: 시제 주의! / 필러 표현: To be honest, ..." value={draft.memo} onChange={change('memo')} />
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
