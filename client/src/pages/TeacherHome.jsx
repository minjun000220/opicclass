import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../App.jsx';

export default function TeacherHome() {
  const { user } = useAuth();
  const [links, setLinks] = useState(null);
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState(false);

  const load = () => api.get('/api/links').then((d) => setLinks(d.links));
  useEffect(() => { load(); }, []);

  const act = async (id, action) => {
    if (action === 'remove' && !confirm('이 학생과의 연결을 끊을까요? 학생 공간의 스크립트도 모두 삭제됩니다.')) return;
    if (action === 'remove') await api.del(`/api/links/${id}`);
    else await api.post(`/api/links/${id}/${action}`);
    load();
  };

  const copyId = () => {
    navigator.clipboard?.writeText(user.username);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!links) return <div className="loading">불러오는 중…</div>;
  const pending = links.filter((l) => l.status === 'pending');
  const students = links
    .filter((l) => l.status === 'accepted')
    .filter((l) => !q || l.other_name.includes(q) || l.other_username.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>내 학생</h1>
          <p className="muted">학생이 내 아이디로 친구 요청을 보내면 여기에서 수락할 수 있어요.</p>
        </div>
        <button className="share-id" onClick={copyId} title="복사">
          <span>내 강사 아이디</span>
          <b>{user.username}</b>
          <em>{copied ? '복사됨 ✓' : '복사'}</em>
        </button>
      </div>

      {pending.length > 0 && (
        <section className="card requests">
          <h3>새 친구 요청 <span className="count">{pending.length}</span></h3>
          {pending.map((l) => (
            <div className="request" key={l.id}>
              <div className="avatar">{l.other_name[0]}</div>
              <div className="grow">
                <b>{l.other_name}</b> <span className="muted">@{l.other_username}</span>
                {l.message && <p className="req-msg">“{l.message}”</p>}
              </div>
              <button className="btn primary sm" onClick={() => act(l.id, 'accept')}>수락</button>
              <button className="btn ghost sm" onClick={() => act(l.id, 'reject')}>거절</button>
            </div>
          ))}
        </section>
      )}

      <div className="toolbar">
        <input className="search" placeholder="학생 이름 / 아이디 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted nowrap">총 {links.filter((l) => l.status === 'accepted').length}명</span>
      </div>

      {students.length === 0 ? (
        <div className="empty">
          <img src="/logo.svg" alt="" width="48" />
          <p>아직 연결된 학생이 없어요.<br />학생에게 강사 아이디 <b>{user.username}</b> 를 알려 주세요.</p>
        </div>
      ) : (
        <div className="grid">
          {students.map((l) => {
            const pct = l.question_count ? Math.round((l.script_count / l.question_count) * 100) : 0;
            return (
              <div className="student-card" key={l.id}>
                <Link to={`/space/${l.id}`} className="student-main">
                  <div className="avatar lg">{l.other_name[0]}</div>
                  <div>
                    <h3>{l.other_name}</h3>
                    <span className="muted">@{l.other_username}</span>
                  </div>
                  {!!Number(l.mock_enabled) && <span className="pill ok mock-on">모의고사 열림</span>}
                </Link>
                <div className="stats">
                  <div><b>{l.topic_count}</b><span>주제</span></div>
                  <div><b>{l.question_count}</b><span>문제</span></div>
                  <div><b>{l.script_count}</b><span>스크립트</span></div>
                </div>
                <div className="progress" title={`스크립트 작성률 ${pct}%`}><i style={{ width: `${pct}%` }} /></div>
                <div className="card-actions">
                  <Link className="btn soft sm" to={`/space/${l.id}`}>스크립트</Link>
                  <Link className="btn soft sm" to={`/space/${l.id}/survey`}>설문</Link>
                  <Link className="btn soft sm" to={`/space/${l.id}/mock`}>모의고사</Link>
                  <button className="btn ghost sm danger" onClick={() => act(l.id, 'remove')}>연결 해제</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
