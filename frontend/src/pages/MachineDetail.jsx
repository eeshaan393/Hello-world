import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api.js';
import { useLiveTelemetry } from '../useLiveTelemetry.js';

export default function MachineDetail() {
  const { id } = useParams();
  const { lastBatch } = useLiveTelemetry();
  const [machine, setMachine] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/machines/${id}`).then(setMachine).catch((err) => setError(err.message));
  }, [id, lastBatch]);

  if (error) return <p className="error">{error}</p>;
  if (!machine) return <p className="muted">Loading machine…</p>;

  const chartData = machine.telemetry.map((row) => ({
    time: row.recorded_at.slice(11, 19),
    temperature_c: row.temperature_c,
    cycle_time_s: row.cycle_time_s,
  }));

  return (
    <>
      <p>
        <Link to="/machines">← All machines</Link>
      </p>
      <section className="card">
        <h2>
          {machine.code} · {machine.name}
        </h2>
        <p className="muted">
          {machine.product_line} · {machine.type} · {machine.location} ·{' '}
          <span className={`status ${machine.status}`}>{machine.status}</span>
        </p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#26314a" />
              <XAxis dataKey="time" stroke="#8fa1c7" />
              <YAxis stroke="#8fa1c7" />
              <Tooltip contentStyle={{ background: '#111a2e', border: '1px solid #26314a' }} />
              <Line type="monotone" dataKey="temperature_c" stroke="#ff9f43" dot={false} />
              <Line type="monotone" dataKey="cycle_time_s" stroke="#4da3ff" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card">
        <h2>Recent alerts</h2>
        {machine.alerts.length === 0 ? (
          <p className="muted">No alerts recorded.</p>
        ) : (
          <ul className="alert-list">
            {machine.alerts.map((alert) => (
              <li key={alert.id}>
                <span className={`badge ${alert.severity}`}>{alert.severity}</span> {alert.message}
                <span className="muted small"> · {alert.created_at}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
