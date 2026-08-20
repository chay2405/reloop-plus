import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import UserDashboard from './pages/UserDashboard';
import WorkerDashboard from './pages/WorkerDashboard';
import LandingPage from './pages/LandingPage';

function getStoredUser() {
  try {
    const raw = localStorage.getItem('reloop_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function RootRoute() {
  const user = getStoredUser();
  if (!user) {
    return <LandingPage />;
  }
  if (user.role === 'WORKER') {
    return <Navigate to="/worker" replace />;
  }
  return <UserDashboard />;
}

function ProtectedWorker({ children }) {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'WORKER') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RootRoute />} />
      <Route
        path="/worker"
        element={
          <ProtectedWorker>
            <WorkerDashboard />
          </ProtectedWorker>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
