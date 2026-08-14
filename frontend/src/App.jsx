import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { useLiveTelemetry } from './useLiveTelemetry.js';
import Dashboard from './pages/Dashboard.jsx';
import Machines from './pages/Machines.jsx';
import MachineDetail from './pages/MachineDetail.jsx';
import Alerts from './pages/Alerts.jsx';
import WorkOrders from './pages/WorkOrders.jsx';
import Login from './pages/Login.jsx';

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, logout } = useAuth();
  const { connected } = useLiveTelemetry();

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">RS</span>
          <div>
            <strong>iFactory Lite</strong>
            <span className="muted"> · Robotspace shop-floor monitor</span>
          </div>
        </div>
        <div className="topbar-right">
          <span className={connected ? 'pill live' : 'pill offline'}>
            {connected ? 'LIVE' : 'OFFLINE'}
          </span>
          {user ? (
            <>
              <span className="muted">
                {user.name} ({user.role})
              </span>
              <button className="btn ghost" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <NavLink className="btn ghost" to="/login">
              Log in
            </NavLink>
          )}
        </div>
      </header>

      <nav className="tabs">
        <NavLink to="/">Dashboard</NavLink>
        <NavLink to="/machines">Machines</NavLink>
        <NavLink to="/alerts">Alerts</NavLink>
        <NavLink to="/work-orders">Work orders</NavLink>
      </nav>

      <main className="content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/machines" element={<Machines />} />
          <Route path="/machines/:id" element={<MachineDetail />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route
            path="/work-orders"
            element={
              <RequireAuth>
                <WorkOrders />
              </RequireAuth>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </div>
  );
}
