import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { api } from './lib/api.js';
import AuthPage from './pages/AuthPage.jsx';
import TeacherHome from './pages/TeacherHome.jsx';
import StudentHome from './pages/StudentHome.jsx';
import SpacePage from './pages/SpacePage.jsx';
import PrintPage from './pages/PrintPage.jsx';
import AdminHome from './pages/AdminHome.jsx';
import PendingPage from './pages/PendingPage.jsx';
import Layout from './components/Layout.jsx';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export default function App() {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    api.get('/api/auth/me').then((d) => setUser(d.user)).catch(() => setUser(null));
  }, []);

  const logout = async () => {
    await api.post('/api/auth/logout');
    setUser(null);
  };

  if (user === undefined) return <div className="boot"><img src="/logo.svg" alt="" /></div>;

  return (
    <AuthCtx.Provider value={{ user, setUser, logout }}>
      <Routes>
        {!user ? (
          <>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </>
        ) : user.pending ? (
          <>
            <Route element={<Layout />}>
              <Route path="/" element={<PendingPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : user.role === 'admin' ? (
          <>
            <Route element={<Layout />}>
              <Route path="/" element={<AdminHome />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        ) : (
          <>
            <Route path="/space/:linkId/print" element={<PrintPage />} />
            <Route element={<Layout />}>
              <Route path="/" element={user.role === 'teacher' ? <TeacherHome /> : <StudentHome />} />
              <Route path="/space/:linkId/*" element={<SpacePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}
      </Routes>
    </AuthCtx.Provider>
  );
}
