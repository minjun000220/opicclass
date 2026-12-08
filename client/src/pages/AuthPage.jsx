import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../App.jsx';
import InstallApp from '../components/InstallApp.jsx';
import Logo from '../components/Logo.jsx';

export default function AuthPage({ mode }) {
  const { setUser } = useAuth();
  const nav = useNavigate();
  const signup = mode === 'signup';
  const [form, setForm] = useState({ role: 'student', username: '', password: '', name: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const d = await api.post(signup ? '/api/auth/signup' : '/api/auth/login', form);
      setUser(d.user);
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-hero">
        <Logo size={44} />
        <h1>말하기 시험,<br />스크립트부터 탄탄하게.</h1>
        <p>강사가 골라 준 기출 문제와 스크립트를 주제별·유형별로 정리하고, 원어민 속도 조절 읽기와 문장별 번역으로 연습하세요.</p>
        <ul>
          <li>주제별 기출 문제 · 묘사/루틴/경험/비교/롤플레이 유형별 정리</li>
          <li>문제 듣기와 스크립트 읽기 (속도 조절)</li>
          <li>문장별 번역 · 설문(Background Survey) 전략 · PDF 정리</li>
          <li>실전처럼 푸는 OPIc 모의고사</li>
        </ul>
        <div className="auth-install"><InstallApp className="btn soft" /></div>
      </div>
      <form className="auth-card" onSubmit={submit}>
        <h2>{signup ? '계정 만들기' : '로그인'}</h2>
        {signup && (
          <div className="seg">
            {[['student', '학생'], ['teacher', '강사']].map(([v, l]) => (
              <button type="button" key={v} className={form.role === v ? 'on' : ''} onClick={() => setForm({ ...form, role: v })}>{l}</button>
            ))}
          </div>
        )}
        {signup && form.role === 'teacher' && (
          <p className="note small">강사 계정은 가입 후 관리자 승인을 받아야 사용할 수 있어요.</p>
        )}
        {signup && (
          <label>이름<input value={form.name} onChange={set('name')} placeholder="홍길동" required /></label>
        )}
        <label>아이디<input value={form.username} onChange={set('username')} placeholder="영문/숫자 3~30자" autoComplete="username" required /></label>
        <label>비밀번호<input type="password" value={form.password} onChange={set('password')} placeholder={signup ? '6자 이상' : ''} autoComplete={signup ? 'new-password' : 'current-password'} required /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? '잠시만요…' : signup ? '가입하기' : '로그인'}</button>
        <p className="muted center">
          {signup ? <>이미 계정이 있나요? <Link to="/login">로그인</Link></> : <>처음이신가요? <Link to="/signup">회원가입</Link></>}
        </p>
      </form>
    </div>
  );
}
