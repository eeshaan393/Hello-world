import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useLiveTelemetry } from '../useLiveTelemetry.js';

export default function Alerts() {
  const { user } = useAuth();
  const { lastBatch } = useLiveTelemetry();
  const [alerts, setAlerts] = useState([]);
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [error, setError] = useState('');

  function load() {
    api(`/alerts?open=${onlyOpen}`).then(setAlerts).catch((err) => setError(err.message));
  }

  useEffect(load, [onlyOpen, lastBatch]);

  async function acknowledge(id) {
    try {
      await api(`/alerts/${id}/acknowledge`, { method: 'POST' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <div className="row-between">
        <h2>Alerts</h2>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={onlyOpen}
            onChange={(e) => setOnlyOpen(e.target.checked)}
          />
          Only unacknowledged
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Severity</th>
            <th>Machine</th>
            <th>Message</th>
            <th>Raised</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id}>
              <td>
                <span className={`badge ${alert.severity}`}>{alert.severity}</span>
              </td>
              <td>{alert.machine_code}</td>
              <td>{alert.message}</td>
              <td className="muted small">{alert.created_at}</td>
              <td>
                {alert.acknowledged ? (
                  <span className="muted small">acknowledged</span>
                ) : (
                  user && (
                    <button className="btn ghost small" onClick={() => acknowledge(alert.id)}>
                      Acknowledge
                    </button>
                  )
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!user && <p className="muted small">Log in to acknowledge alerts.</p>}
    </section>
  );
}
