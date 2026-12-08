import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../App.jsx';

export default function PendingPage() {
  const { user, setUser } = useAuth();
  const [checking, setChecking] = useState(false);
  const check = async () => {
    setChecking(true);
    try {
      const d = await api.get('/api/auth/me');
      setUser(d.user);
    } finally {
      setChecking(false);
    }
  };
  return (
    <div className="page">
      <div className="card pending-card">
        <div className="pending-icon">⏳</div>
        <h2>관리자 승인을 기다리고 있어요</h2>
        <p className="muted">{user.name} 선생님, 가입 신청이 접수됐어요. 관리자가 승인하면 학생을 받고 스크립트를 만들 수 있어요.</p>
        <button className="btn primary" disabled={checking} onClick={check}>{checking ? '확인 중…' : '승인 여부 다시 확인'}</button>
      </div>
    </div>
  );
}
