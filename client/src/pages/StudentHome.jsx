import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../lib/api.js';

const STATUS = { pending: '수락 대기 중', rejected: '거절됨', accepted: '연결됨' };

export default function StudentHome() {
  const [links, setLinks] = useState(null);
  const [form, setForm] = useState({ teacherUsername: '', message: '' });
  const [msg, setMsg] = useState(null);

  const load = () => api.get('/api/links').then((d) => setLinks(d.links));
  useEffect(() => { load(); }, []);

  const send = async (e) => {
    e.preventDefault();
    setMsg(null);
    try {
      await api.post('/api/links', form);
      setMsg({ ok: true, text: '요청을 보냈어요. 강사가 수락하면 내 공간이 열립니다.' });
      setForm({ teacherUsername: '', message: '' });
      load();
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  };

  if (!links) return <div className="loading">불러오는 중…</div>;
  const accepted = links.filter((l) => l.status === 'accepted');
  // 강사가 한 명뿐이면 바로 내 공간으로 이동
  if (accepted.length === 1 && links.length === 1) return <Navigate to={`/space/${accepted[0].id}`} replace />;

  return (
    <div className="page narrow">
      <div className="page-head">
        <div>
          <h1>내 강사</h1>
          <p className="muted">강사 아이디로 친구 요청을 보내면, 수락 후 나만의 스크립트 공간이 생겨요.</p>
        </div>
      </div>

      {accepted.length > 0 && (
        <div className="grid">
          {accepted.map((l) => (
            <Link to={`/space/${l.id}`} className="student-card link" key={l.id}>
              <div className="student-main">
                <div className="avatar lg teacher">{l.other_name[0]}</div>
                <div>
                  <h3>{l.other_name} 선생님</h3>
                  <span className="muted">@{l.other_username}</span>
                </div>
              </div>
              <div className="stats">
                <div><b>{l.topic_count}</b><span>주제</span></div>
                <div><b>{l.question_count}</b><span>문제</span></div>
                <div><b>{l.script_count}</b><span>스크립트</span></div>
              </div>
              <span className="btn primary sm block">내 공간 열기 →</span>
            </Link>
          ))}
        </div>
      )}

      <form className="card connect" onSubmit={send}>
        <h3>강사에게 친구 요청</h3>
        <div className="row">
          <input placeholder="강사 아이디" value={form.teacherUsername} onChange={(e) => setForm({ ...form, teacherUsername: e.target.value })} required />
          <input className="grow" placeholder="한마디 (선택) 예: 다음 달 IH 목표입니다!" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          <button className="btn primary">요청 보내기</button>
        </div>
        {msg && <p className={msg.ok ? 'success' : 'error'}>{msg.text}</p>}
      </form>

      {links.some((l) => l.status !== 'accepted') && (
        <section className="card">
          <h3>보낸 요청</h3>
          {links.filter((l) => l.status !== 'accepted').map((l) => (
            <div className="request" key={l.id}>
              <div className="avatar">{l.other_name[0]}</div>
              <div className="grow"><b>{l.other_name}</b> <span className="muted">@{l.other_username}</span></div>
              <span className={`status ${l.status}`}>{STATUS[l.status]}</span>
              <button className="btn ghost sm" onClick={() => api.del(`/api/links/${l.id}`).then(load)}>취소</button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
