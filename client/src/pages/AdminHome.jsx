import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const day = (d) => new Date(String(d).replace(' ', 'T') + (/[Z+]/.test(String(d)) ? '' : 'Z')).toLocaleDateString('ko-KR');

export default function AdminHome() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('teachers');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(() => new Set());

  const load = () => api.get('/api/admin/users').then(setData).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const approve = async (u) => {
    await api.post(`/api/admin/users/${u.id}/approve`);
    load();
  };
  const remove = async (u, label) => {
    const extra = u.role === 'teacher'
      ? '\n이 강사의 학생 공간(스크립트·모의고사 기록)도 모두 지워집니다. 학생 계정은 남아요.'
      : '\n이 학생의 스크립트·연습·모의고사 기록도 모두 지워집니다.';
    if (!confirm(`${label} ${u.name}(@${u.username}) 계정을 삭제할까요?${extra}\n되돌릴 수 없어요.`)) return;
    try {
      await api.del(`/api/admin/users/${u.id}`);
      load();
    } catch (e) {
      alert(e.message);
    }
  };
  const toggle = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  if (error) return <div className="page"><p className="error">{error}</p></div>;
  if (!data) return <div className="loading">불러오는 중…</div>;

  const match = (u) => !q || u.name.includes(q) || u.username.toLowerCase().includes(q.toLowerCase());
  const pending = data.teachers.filter((t) => !t.approved);
  const teachers = data.teachers.filter((t) => t.approved && match(t));
  const students = data.students.filter(match);

  return (
    <div className="page admin">
      <div className="page-head">
        <div>
          <h1>관리자</h1>
          <p className="muted">강사 가입 승인, 모든 강사와 학생 확인, 계정 삭제를 할 수 있어요.</p>
        </div>
        <div className="admin-stats">
          <div><b>{data.teachers.filter((t) => t.approved).length}</b><span>강사</span></div>
          <div><b>{data.students.length}</b><span>학생</span></div>
          <div className={pending.length ? 'hot' : ''}><b>{pending.length}</b><span>승인 대기</span></div>
        </div>
      </div>

      {pending.length > 0 && (
        <section className="card requests">
          <h3>강사 가입 승인 대기 <span className="count">{pending.length}</span></h3>
          {pending.map((t) => (
            <div className="request" key={t.id}>
              <div className="avatar">{t.name[0]}</div>
              <div className="grow">
                <b>{t.name}</b> <span className="muted">@{t.username}</span>
                <p className="muted small">{day(t.created_at)} 가입 신청</p>
              </div>
              <button className="btn primary sm" onClick={() => approve(t)}>승인</button>
              <button className="btn ghost sm" onClick={() => remove(t, '가입 신청을 거절하고')}>거절</button>
            </div>
          ))}
        </section>
      )}

      <div className="admin-bar">
        <div className="seg">
          <button className={tab === 'teachers' ? 'on' : ''} onClick={() => setTab('teachers')}>강사 ({data.teachers.filter((t) => t.approved).length})</button>
          <button className={tab === 'students' ? 'on' : ''} onClick={() => setTab('students')}>학생 ({data.students.length})</button>
        </div>
        <input className="search" placeholder="이름 또는 아이디 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {tab === 'teachers' ? (
        <section className="admin-list">
          {!teachers.length && <p className="muted">강사가 없어요.</p>}
          {teachers.map((t) => {
            const accepted = t.students.filter((s) => s.link.status === 'accepted');
            const waiting = t.students.filter((s) => s.link.status === 'pending');
            return (
              <div className="card admin-item" key={t.id}>
                <div className="ai-row">
                  <button className="ai-main" onClick={() => toggle(t.id)}>
                    <div className="avatar">{t.name[0]}</div>
                    <div className="grow">
                      <b>{t.name}</b> <span className="muted">@{t.username}</span>
                      <p className="muted small">학생 {accepted.length}명{waiting.length ? ` · 요청 대기 ${waiting.length}명` : ''} · {day(t.created_at)} 가입</p>
                    </div>
                    <span className="muted">{open.has(t.id) ? '▴' : '▾'}</span>
                  </button>
                  <button className="btn ghost xs danger" onClick={() => remove(t, '강사')}>삭제</button>
                </div>
                {open.has(t.id) && (
                  <div className="ai-students">
                    {!t.students.length && <p className="muted small">연결된 학생이 없어요.</p>}
                    {t.students.map((s) => (
                      <div className="ai-student" key={s.link.id}>
                        <b>{s.name}</b> <span className="muted small">@{s.username}</span>
                        {s.link.status === 'pending' && <span className="pill">요청 대기</span>}
                        <span className="grow" />
                        <span className="muted small">주제 {s.link.topic_count} · 스크립트 {s.link.script_count}/{s.link.question_count} · 모의고사 {s.link.mock_count}회</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section className="admin-list">
          {!students.length && <p className="muted">학생이 없어요.</p>}
          {students.map((s) => (
            <div className="card admin-item" key={s.id}>
              <div className="ai-row">
                <div className="ai-main static">
                  <div className="avatar">{s.name[0]}</div>
                  <div className="grow">
                    <b>{s.name}</b> <span className="muted">@{s.username}</span>
                    <p className="muted small">
                      {s.teachers.length
                        ? s.teachers.map((t) => `${t.name} 선생님${t.status === 'pending' ? '(요청 대기)' : ''}`).join(', ')
                        : '연결된 강사 없음'} · {day(s.created_at)} 가입
                    </p>
                  </div>
                </div>
                <button className="btn ghost xs danger" onClick={() => remove(s, '학생')}>삭제</button>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
