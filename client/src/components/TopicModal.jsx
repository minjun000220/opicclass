import { useState } from 'react';
import { api } from '../lib/api.js';
import { PRESET_TOPICS, surveyTopic } from '@shared/bank.js';
import { SURVEY_PARTS, MULTI_PART_IDS } from '@shared/survey.js';

export default function TopicModal({ linkId, existing, onClose, onCreated }) {
  const [mode, setMode] = useState('bank');
  const [picked, setPicked] = useState([]);
  const [withQuestions, setWithQuestions] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');

  const toggle = (k) => setPicked(picked.includes(k) ? picked.filter((x) => x !== k) : [...picked, k]);
  const has = (t) => existing.includes(t);

  const submit = async () => {
    setError('');
    try {
      const body = mode === 'bank' ? { templateKeys: picked, withQuestions } : { title, category };
      onCreated(await api.post(`/api/spaces/${linkId}/topics`, body));
    } catch (e) {
      setError(e.message);
    }
  };

  const Chip = ({ k, label }) => {
    const done = has(label);
    return (
      <button type="button" disabled={done} className={`pick ${picked.includes(k) ? 'on' : ''}`} onClick={() => toggle(k)}>
        {label}{done && ' ✓'}
      </button>
    );
  };

  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h3>주제 추가</h3>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <div className="seg">
          <button className={mode === 'bank' ? 'on' : ''} onClick={() => setMode('bank')}>문제 은행에서 고르기</button>
          <button className={mode === 'custom' ? 'on' : ''} onClick={() => setMode('custom')}>직접 만들기</button>
        </div>

        {mode === 'bank' ? (
          <div className="modal-body">
            <div className="pick-group">
              <h4>기본 · 롤플레이 · 사회적 이슈 · 돌발</h4>
              <div className="picks">{PRESET_TOPICS.map((t) => <Chip key={t.key} k={t.key} label={t.title} />)}</div>
            </div>
            {SURVEY_PARTS.filter((p) => MULTI_PART_IDS.includes(p.id)).map((p) => (
              <div className="pick-group" key={p.id}>
                <h4>{p.title.replace(/^\d\.\s*/, '')}</h4>
                <div className="picks">
                  {p.options.filter((o) => o.en).map((o) => <Chip key={o.id} k={o.id} label={surveyTopic(o.id).title} />)}
                </div>
              </div>
            ))}
            <label className="check">
              <input type="checkbox" checked={withQuestions} onChange={(e) => setWithQuestions(e.target.checked)} />
              레벨 1~6 기본 문제(묘사·루틴·경험·비교·이슈)도 함께 넣기
            </label>
          </div>
        ) : (
          <div className="modal-body">
            <label>주제 이름<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 좋아하는 카페" /></label>
            <label>분류 (선택)<input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="예: 설문 / 돌발 / 롤플레이" /></label>
          </div>
        )}

        {error && <p className="error">{error}</p>}
        <div className="modal-foot">
          <button className="btn ghost" onClick={onClose}>취소</button>
          <button className="btn primary" disabled={mode === 'bank' ? !picked.length : !title.trim()} onClick={submit}>
            {mode === 'bank' ? `${picked.length}개 주제 만들기` : '만들기'}
          </button>
        </div>
      </div>
    </div>
  );
}
