import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../App.jsx';
import { QTYPES } from '@shared/qtypes.js';
import { TypeBadge } from '../components/Badges.jsx';
import QuestionDetail from '../components/QuestionDetail.jsx';
import TopicModal from '../components/TopicModal.jsx';
import SurveyTab from '../components/SurveyTab.jsx';
import MockTab from '../components/MockTab.jsx';
import PracticeTab from '../components/PracticeTab.jsx';
import SentenceTab from '../components/SentenceTab.jsx';

export default function SpacePage() {
  const { linkId } = useParams();
  const { user } = useAuth();
  const [space, setSpace] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(
    () => api.get(`/api/spaces/${linkId}`).then(setSpace).catch((e) => setError(e.message)),
    [linkId],
  );
  useEffect(() => { reload(); }, [reload]);

  if (error) return <div className="page"><p className="error">{error}</p><Link to="/">← 처음으로</Link></div>;
  if (!space) return <div className="loading">불러오는 중…</div>;

  const isTeacher = user.id === space.teacher.id;
  const other = isTeacher ? space.student : space.teacher;

  return (
    <div className="space">
      <div className="space-head">
        <div className="space-title">
          {isTeacher && <Link to="/" className="back">← 학생 목록</Link>}
          <h1>
            {isTeacher ? <>{other.name}<small> 학생의 공간</small></> : <>내 스크립트<small> · {other.name} 선생님</small></>}
          </h1>
        </div>
        <nav className="tabs">
          <NavLink end to={`/space/${linkId}`}>스크립트</NavLink>
          <NavLink to={`/space/${linkId}/practice`}>암기 연습</NavLink>
          <NavLink to={`/space/${linkId}/survey`}>설문 전략</NavLink>
          <NavLink to={`/space/${linkId}/sentences`}>{!isTeacher && !space.link.sentence_enabled ? '🔒 ' : ''}문장 연습</NavLink>
          <NavLink to={`/space/${linkId}/mock`}>{!isTeacher && !space.link.mock_enabled ? '🔒 ' : ''}모의고사</NavLink>
          <a href={`/space/${linkId}/print`} target="_blank" rel="noreferrer">PDF 정리 ↗</a>
        </nav>
      </div>
      <Routes>
        <Route path="practice" element={<PracticeTab linkId={linkId} isTeacher={isTeacher} studentName={space.student.name} />} />
        <Route path="sentences" element={<SentenceTab linkId={linkId} space={space} isTeacher={isTeacher} reload={reload} />} />
        <Route path="mock" element={<MockTab linkId={linkId} space={space} isTeacher={isTeacher} reload={reload} />} />
        <Route path="survey" element={<SurveyTab linkId={linkId} isTeacher={isTeacher} onTopicsCreated={reload} />} />
        <Route path="*" element={<ScriptsTab space={space} isTeacher={isTeacher} reload={reload} />} />
      </Routes>
    </div>
  );
}

function ScriptsTab({ space, isTeacher, reload }) {
  const [params, setParams] = useSearchParams();
  const topicId = Number(params.get('t')) || space.topics[0]?.id || null;
  const questionId = Number(params.get('q')) || null;
  const [showModal, setShowModal] = useState(false);

  const select = (t, q) => {
    const p = {};
    if (t) p.t = t;
    if (q) p.q = q;
    setParams(p);
  };

  const topic = space.topics.find((t) => t.id === topicId);
  const groups = useMemo(() => {
    const m = new Map();
    space.topics.forEach((t) => {
      const k = t.category || '기타';
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(t);
    });
    return [...m.entries()];
  }, [space.topics]);

  return (
    <div className="scripts">
      <aside className="topics">
        <div className="topics-head">
          <span>주제 폴더</span>
          {isTeacher && <button className="btn primary xs" onClick={() => setShowModal(true)}>+ 주제</button>}
        </div>
        {space.topics.length === 0 && (
          <p className="muted small pad">
            {isTeacher ? '아직 주제가 없어요. “+ 주제”나 설문 전략 탭에서 한 번에 만들 수 있어요.' : '선생님이 아직 공개한 문제가 없어요.'}
          </p>
        )}
        {groups.map(([cat, list]) => (
          <div key={cat} className="topic-group">
            <div className="topic-cat">{cat}</div>
            {list.map((t) => (
              <button key={t.id} className={`topic ${t.id === topicId ? 'on' : ''}`} onClick={() => select(t.id)}>
                <span className="folder">▤</span>
                <span className="grow ellipsis">{t.title}</span>
                {isTeacher ? (
                  <span className="topic-count" title="학생에게 공개 / 전체 문제">{t.visible_count}/{t.question_count}</span>
                ) : (
                  <span className="topic-count" title="스크립트 / 문제">{t.script_count}/{t.question_count}</span>
                )}
              </button>
            ))}
          </div>
        ))}
      </aside>

      {topic ? (
        <TopicView
          key={topic.id}
          topic={topic}
          isTeacher={isTeacher}
          questionId={questionId}
          onSelect={(q) => select(topic.id, q)}
          onChanged={reload}
          onDeleted={() => { select(null); reload(); }}
        />
      ) : (
        <div className="empty grow">
          <img src="/logo.svg" alt="" width="48" />
          <p>왼쪽에서 주제를 선택하세요.</p>
        </div>
      )}

      {showModal && (
        <TopicModal
          linkId={space.link.id}
          existing={space.topics.map((t) => t.title)}
          onClose={() => setShowModal(false)}
          onCreated={(d) => { setShowModal(false); reload().then(() => d.ids?.[0] && select(d.ids[0])); }}
        />
      )}
    </div>
  );
}

function TopicView({ topic, isTeacher, questionId, onSelect, onChanged, onDeleted }) {
  const [data, setData] = useState(null);
  const [type, setType] = useState('');
  const [show, setShow] = useState('all'); // 강사용: all | visible | hidden
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => api.get(`/api/topics/${topic.id}/questions`).then(setData), [topic.id]);
  useEffect(() => { load(); }, [load]);

  if (!data) return <div className="loading grow">불러오는 중…</div>;

  const qs = data.questions.filter(
    (q) => (!type || q.qtype === type) && (show === 'all' || (show === 'visible' ? q.visible : !q.visible)),
  );
  const usedTypes = QTYPES.filter((t) => data.questions.some((q) => q.qtype === t.id));
  const sections = QTYPES.map((t) => [t.ko, qs.filter((q) => q.qtype === t.id), t.hint]).filter(([, l]) => l.length);
  const current = data.questions.find((q) => q.id === questionId);
  const visibleCount = data.questions.filter((q) => q.visible).length;

  const patchLocal = (q) => setData((d) => ({ ...d, questions: d.questions.map((x) => (x.id === q.id ? q : x)) }));

  const rename = async () => {
    const title = prompt('주제 이름', topic.title);
    if (!title || title === topic.title) return;
    await api.patch(`/api/topics/${topic.id}`, { title });
    onChanged();
  };
  const remove = async () => {
    if (!confirm(`“${topic.title}” 주제와 안의 문제·스크립트를 모두 삭제할까요?`)) return;
    await api.del(`/api/topics/${topic.id}`);
    onDeleted();
  };
  const addQuestion = async (q) => {
    const d = await api.post(`/api/topics/${topic.id}/questions`, q);
    setAdding(false);
    await load();
    onChanged();
    onSelect(d.question.id);
  };
  const toggleVisible = async (e, q) => {
    e.stopPropagation();
    const d = await api.patch(`/api/questions/${q.id}`, { visible: !q.visible });
    patchLocal(d.question);
    onChanged();
  };
  // 지금 보이는(필터된) 문제들만 한꺼번에 공개/숨김
  const setIds = async (ids, visible) => {
    // 화면 먼저 바꾸고 서버에 저장
    setData((d) => ({ ...d, questions: d.questions.map((x) => (ids.includes(x.id) ? { ...x, visible: visible ? 1 : 0 } : x)) }));
    await api.post(`/api/topics/${topic.id}/visibility`, { visible, ids });
    onChanged();
  };
  const setAll = (visible) => setIds(qs.map((q) => q.id), visible);

  return (
    <div className={`topic-view ${current ? 'has-detail' : ''}`}>
      <section className="qlist">
        <div className="qlist-head">
          <h2>{topic.title}</h2>
          {isTeacher && (
            <div className="row-actions">
              <button className="icon-btn" title="이름 바꾸기" onClick={rename}>✎</button>
              <button className="icon-btn danger" title="주제 삭제" onClick={remove}>🗑</button>
            </div>
          )}
        </div>

        {isTeacher && (
          <div className="visibility-bar">
            <span className="vb-help">☑ <b>체크한 문제만</b> 학생에게 보여요</span>
            <span className="vb-count">공개 <b>{visibleCount}</b> / {data.questions.length}</span>
            <span className="grow" />
            <button className="btn soft xs" onClick={() => setAll(true)} disabled={!qs.length}>{type || show !== 'all' ? '이 목록 ' : '모두 '}체크</button>
            <button className="btn ghost xs" onClick={() => setAll(false)} disabled={!qs.length}>{type || show !== 'all' ? '이 목록 ' : '모두 '}해제</button>
          </div>
        )}

        <div className="filters">
          <div className="chips">
            <button className={!type ? 'on' : ''} onClick={() => setType('')}>모든 유형</button>
            {usedTypes.map((t) => (
              <button key={t.id} className={type === t.id ? 'on' : ''} onClick={() => setType(type === t.id ? '' : t.id)}>{t.ko}</button>
            ))}
          </div>
          {isTeacher && (
            <div className="seg mini">
              {[['all', '전체'], ['visible', '체크한 문제'], ['hidden', '숨긴 문제']].map(([k, l]) => (
                <button key={k} className={show === k ? 'on' : ''} onClick={() => setShow(k)}>{l}</button>
              ))}
            </div>
          )}
        </div>

        {sections.length === 0 && (
          <p className="muted pad">{data.questions.length ? '조건에 맞는 문제가 없어요.' : '아직 문제가 없어요.'}</p>
        )}
        {sections.map(([title, list, hint]) => (
          <div className="qsection" key={title}>
            <div className="qsection-title">
              {isTeacher && (
                <input
                  type="checkbox"
                  className="sec-check"
                  title="이 유형 모두 체크/해제"
                  checked={list.every((q) => q.visible)}
                  ref={(el) => el && (el.indeterminate = list.some((q) => q.visible) && !list.every((q) => q.visible))}
                  onChange={(e) => setIds(list.map((q) => q.id), e.target.checked)}
                />
              )}
              {title}{hint && <span> · {hint}</span>}<em>{isTeacher ? `${list.filter((q) => q.visible).length}/${list.length}` : list.length}</em>
            </div>
            {list.map((q) => (
              <div key={q.id} role="button" tabIndex={0} className={`qitem ${isTeacher ? 'with-check' : ''} ${q.id === questionId ? 'on' : ''} ${isTeacher && !q.visible ? 'hidden-q' : ''}`} onClick={() => onSelect(q.id)} onKeyDown={(e) => e.key === 'Enter' && onSelect(q.id)}>
                {isTeacher && (
                  <label className="q-check" title={q.visible ? '학생에게 보이는 중 (체크 해제하면 숨김)' : '학생에게 숨김 (체크하면 보여 줌)'} onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" checked={!!q.visible} onChange={(e) => toggleVisible(e, q)} />
                  </label>
                )}
                <div className="qitem-body">
                  <div className="qitem-badges">
                    <TypeBadge type={q.qtype} />
                    {isTeacher && q.ai_grade && <span className="ai-grade" title="AI 예상 등급">예상 {q.ai_grade}</span>}
                    {isTeacher && q.script_by === 'student' && <span className="by-student" title="학생이 스크립트를 고쳤어요">학생 수정</span>}
                    {q.script.trim() ? <span className="dot done" title="스크립트 있음">스크립트 ✓</span> : <span className="dot">미작성</span>}
                    {isTeacher && <span className={`vis-label ${q.visible ? 'on' : ''}`}>{q.visible ? '학생에게 보임' : '숨김'}</span>}
                  </div>
                  <p>{q.text}</p>
                  {q.ko && <p className="qitem-ko">{q.ko}</p>}
                </div>
              </div>
            ))}
          </div>
        ))}

        {isTeacher && (adding ? (
          <NewQuestion onCancel={() => setAdding(false)} onSave={addQuestion} defaults={{ qtype: type || 'describe' }} />
        ) : (
          <button className="btn dashed block" onClick={() => setAdding(true)}>+ 문제 직접 추가</button>
        ))}
      </section>

      {current && (
        <QuestionDetail
          key={current.id}
          question={current}
          isTeacher={isTeacher}
          onClose={() => onSelect(null)}
          onSaved={(q) => { patchLocal(q); onChanged(); }}
          onDeleted={() => { onSelect(null); load(); onChanged(); }}
        />
      )}
    </div>
  );
}

function NewQuestion({ defaults, onSave, onCancel }) {
  const [q, setQ] = useState({ ...defaults, text: '', ko: '' });
  return (
    <form className="card new-q" onSubmit={(e) => { e.preventDefault(); onSave(q); }}>
      <select value={q.qtype} onChange={(e) => setQ({ ...q, qtype: e.target.value })}>
        {QTYPES.map((t) => <option key={t.id} value={t.id}>{t.ko}{t.hint ? ` — ${t.hint}` : ''}</option>)}
      </select>
      <textarea autoFocus rows={3} placeholder="영어 문제를 입력하세요" value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} required />
      <input placeholder="한국어 요약 (선택) 예: 좋아하는 공원 묘사" value={q.ko} onChange={(e) => setQ({ ...q, ko: e.target.value })} />
      <p className="muted small">직접 추가한 문제는 바로 학생에게 공개돼요.</p>
      <div className="row end">
        <button type="button" className="btn ghost sm" onClick={onCancel}>취소</button>
        <button className="btn primary sm">추가</button>
      </div>
    </form>
  );
}
