import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../App.jsx';
import { QTYPES } from '@shared/qtypes.js';
import { LevelBadge, TypeBadge } from '../components/Badges.jsx';
import QuestionDetail from '../components/QuestionDetail.jsx';
import TopicModal from '../components/TopicModal.jsx';
import SurveyTab from '../components/SurveyTab.jsx';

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
          <NavLink to={`/space/${linkId}/survey`}>설문 전략</NavLink>
          <a href={`/space/${linkId}/print`} target="_blank" rel="noreferrer">PDF 정리 ↗</a>
        </nav>
      </div>
      <Routes>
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
            {isTeacher ? '아직 주제가 없어요. “+ 주제”나 설문 전략 탭에서 한 번에 만들 수 있어요.' : '선생님이 아직 주제를 만들지 않았어요.'}
          </p>
        )}
        {groups.map(([cat, list]) => (
          <div key={cat} className="topic-group">
            <div className="topic-cat">{cat}</div>
            {list.map((t) => (
              <button key={t.id} className={`topic ${t.id === topicId ? 'on' : ''}`} onClick={() => select(t.id)}>
                <span className="folder">▤</span>
                <span className="grow ellipsis">{t.title}</span>
                <span className="topic-count" title="스크립트 / 문제">{t.script_count}/{t.question_count}</span>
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
  const [lv, setLv] = useState(0);
  const [type, setType] = useState('');
  const [groupBy, setGroupBy] = useState(() => localStorage.getItem('oig.groupBy') || 'type');
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => api.get(`/api/topics/${topic.id}/questions`).then(setData), [topic.id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => localStorage.setItem('oig.groupBy', groupBy), [groupBy]);

  if (!data) return <div className="loading grow">불러오는 중…</div>;

  const qs = data.questions.filter((q) => (!lv || q.level === lv) && (!type || q.qtype === type));
  const usedTypes = QTYPES.filter((t) => data.questions.some((q) => q.qtype === t.id));
  const sections =
    groupBy === 'type'
      ? QTYPES.map((t) => [t.ko, qs.filter((q) => q.qtype === t.id), t.hint]).filter(([, l]) => l.length)
      : [1, 2, 3, 4, 5, 6].map((n) => [`Level ${n}`, qs.filter((q) => q.level === n)]).filter(([, l]) => l.length);
  const current = data.questions.find((q) => q.id === questionId);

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

        <div className="filters">
          <div className="chips">
            <button className={!lv ? 'on' : ''} onClick={() => setLv(0)}>전체</button>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n} className={lv === n ? 'on' : ''} onClick={() => setLv(lv === n ? 0 : n)}>Lv.{n}</button>
            ))}
          </div>
          <div className="chips">
            <button className={!type ? 'on' : ''} onClick={() => setType('')}>모든 유형</button>
            {usedTypes.map((t) => (
              <button key={t.id} className={`${type === t.id ? 'on' : ''}`} onClick={() => setType(type === t.id ? '' : t.id)}>{t.ko}</button>
            ))}
          </div>
          <div className="seg mini">
            <button className={groupBy === 'type' ? 'on' : ''} onClick={() => setGroupBy('type')}>유형별</button>
            <button className={groupBy === 'level' ? 'on' : ''} onClick={() => setGroupBy('level')}>레벨별</button>
          </div>
        </div>

        {sections.length === 0 && <p className="muted pad">조건에 맞는 문제가 없어요.</p>}
        {sections.map(([title, list, hint]) => (
          <div className="qsection" key={title}>
            <div className="qsection-title">{title}{hint && <span> · {hint}</span>}<em>{list.length}</em></div>
            {list.map((q) => (
              <button key={q.id} className={`qitem ${q.id === questionId ? 'on' : ''}`} onClick={() => onSelect(q.id)}>
                <div className="qitem-badges">
                  <LevelBadge level={q.level} />
                  <TypeBadge type={q.qtype} />
                  {q.script.trim() ? <span className="dot done" title="스크립트 있음">스크립트 ✓</span> : <span className="dot">미작성</span>}
                </div>
                <p>{q.text}</p>
              </button>
            ))}
          </div>
        ))}

        {isTeacher && (adding ? (
          <NewQuestion onCancel={() => setAdding(false)} onSave={addQuestion} defaults={{ level: lv || 3, qtype: type || 'describe' }} />
        ) : (
          <button className="btn dashed block" onClick={() => setAdding(true)}>+ 문제 추가</button>
        ))}
      </section>

      {current && (
        <QuestionDetail
          key={current.id}
          question={current}
          isTeacher={isTeacher}
          onClose={() => onSelect(null)}
          onSaved={(q) => { setData((d) => ({ ...d, questions: d.questions.map((x) => (x.id === q.id ? q : x)) })); onChanged(); }}
          onDeleted={() => { onSelect(null); load(); onChanged(); }}
        />
      )}
    </div>
  );
}

function NewQuestion({ defaults, onSave, onCancel }) {
  const [q, setQ] = useState({ ...defaults, text: '' });
  return (
    <form className="card new-q" onSubmit={(e) => { e.preventDefault(); onSave(q); }}>
      <div className="row">
        <select value={q.level} onChange={(e) => setQ({ ...q, level: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Lv.{n}</option>)}
        </select>
        <select value={q.qtype} onChange={(e) => setQ({ ...q, qtype: e.target.value })}>
          {QTYPES.map((t) => <option key={t.id} value={t.id}>{t.ko}</option>)}
        </select>
      </div>
      <textarea autoFocus rows={3} placeholder="영어 문제를 입력하세요" value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} required />
      <div className="row end">
        <button type="button" className="btn ghost sm" onClick={onCancel}>취소</button>
        <button className="btn primary sm">추가</button>
      </div>
    </form>
  );
}
