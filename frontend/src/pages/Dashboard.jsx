import { useEffect, useState } from 'react';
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

function Kpi({ label, value, hint }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [error, setError] = useState('');
  const { lastBatch } = useLiveTelemetry();

  useEffect(() => {
    Promise.all([api('/metrics/summary'), api('/metrics/production?minutes=30')])
      .then(([summaryData, trendData]) => {
        setSummary(summaryData);
        setTrend(trendData);
      })
      .catch((err) => setError(err.message));
  }, [lastBatch]);

  if (error) return <p className="error">{error}</p>;
  if (!summary) return <p className="muted">Loading dashboard…</p>;

  return (
    <>
      <div className="kpi-grid">
        <Kpi
          label="Availability"
          value={`${summary.availability_pct}%`}
          hint={`${summary.machines.running}/${summary.machines.total} assets running`}
        />
        <Kpi label="Units (last hour)" value={summary.units_last_hour} />
        <Kpi label="Avg cycle time" value={`${summary.avg_cycle_time_s}s`} />
        <Kpi label="Open alerts" value={summary.open_alerts} hint="unacknowledged" />
        <Kpi label="Machines down" value={summary.machines.down} />
        <Kpi
          label="Work orders in progress"
          value={summary.work_orders.in_progress ?? 0}
          hint={`${summary.work_orders.done ?? 0} completed`}
        />
      </div>

      <section className="card">
        <h2>Production trend (units per minute)</h2>
        <div className="chart">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#26314a" />
              <XAxis dataKey="minute" tickFormatter={(v) => v.slice(11, 16)} stroke="#8fa1c7" />
              <YAxis stroke="#8fa1c7" />
              <Tooltip
                contentStyle={{ background: '#111a2e', border: '1px solid #26314a' }}
                labelFormatter={(v) => v.slice(11, 16)}
              />
              <Line type="monotone" dataKey="units" stroke="#4da3ff" strokeWidth={2} dot={false} />
              <Line
                type="monotone"
                dataKey="avg_temperature_c"
                stroke="#ff9f43"
                strokeWidth={1.5}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {lastBatch && (
        <section className="card">
          <h2>Latest live readings</h2>
          <p className="muted small">Pushed at {new Date(lastBatch.at).toLocaleTimeString()}</p>
          <table>
            <thead>
              <tr>
                <th>Machine</th>
                <th>Status</th>
                <th>Cycle time</th>
                <th>Temp</th>
                <th>Battery</th>
              </tr>
            </thead>
            <tbody>
              {lastBatch.readings.map((reading) => (
                <tr key={reading.machine_id}>
                  <td>
                    {reading.code} · {reading.name}
                  </td>
                  <td>
                    <span className={`status ${reading.status}`}>{reading.status}</span>
                  </td>
                  <td>{reading.cycle_time_s}s</td>
                  <td>{reading.temperature_c}°C</td>
                  <td>{reading.battery_pct === null ? '—' : `${reading.battery_pct}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
