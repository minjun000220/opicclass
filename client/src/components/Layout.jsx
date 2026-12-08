import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../App.jsx';
import Logo from './Logo.jsx';
import InstallApp from './InstallApp.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand"><Logo size={30} /></Link>
        <div className="topbar-right">
          <InstallApp className="btn soft sm install-btn" />
          <span className={`role-pill ${user.role}`}>{{ admin: '관리자', teacher: '강사' }[user.role] || '학생'}</span>
          <span className="me">{user.name} <small>@{user.username}</small></span>
          <button className="btn ghost sm" onClick={logout}>로그아웃</button>
        </div>
      </header>
      <main className="main"><Outlet /></main>
    </div>
  );
}
