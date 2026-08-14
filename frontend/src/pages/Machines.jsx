import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useLiveTelemetry } from '../useLiveTelemetry.js';

const EMPTY_FORM = {
  code: '',
  name: '',
  product_line: 'Legato',
  type: 'robot_cell',
  location: '',
};

export default function Machines() {
  const { user } = useAuth();
  const { lastBatch } = useLiveTelemetry();
  const [machines, setMachines] = useState([]);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  function load() {
    const query = filter ? `?product_line=${encodeURIComponent(filter)}` : '';
    api(`/machines${query}`).then(setMachines).catch((err) => setError(err.message));
  }

  useEffect(load, [filter, lastBatch]);

  const canEdit = user && ['admin', 'supervisor'].includes(user.role);

  async function addMachine(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/machines', { method: 'POST', body: form });
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    try {
      await api(`/machines/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <section className="card">
        <div className="row-between">
          <h2>Assets</h2>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All product lines</option>
            <option value="Legato">Legato</option>
            <option value="Scoot">Scoot</option>
            <option value="ioWare">ioWare</option>
          </select>
        </div>
        {error && <p className="error">{error}</p>}
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Line</th>
              <th>Location</th>
              <th>Status</th>
              <th>Temp</th>
              <th>Battery</th>
              <th>Open alerts</th>
              {canEdit && <th />}
            </tr>
          </thead>
          <tbody>
            {machines.map((machine) => (
              <tr key={machine.id}>
                <td>
                  <Link to={`/machines/${machine.id}`}>{machine.code}</Link>
                </td>
                <td>{machine.name}</td>
                <td>{machine.product_line}</td>
                <td>{machine.location}</td>
                <td>
                  <span className={`status ${machine.status}`}>{machine.status}</span>
                </td>
                <td>{machine.temperature_c ?? '—'}</td>
                <td>{machine.battery_pct === null ? '—' : `${machine.battery_pct}%`}</td>
                <td>{machine.open_alerts}</td>
                {canEdit && (
                  <td>
                    {user.role === 'admin' && (
                      <button className="btn ghost small" onClick={() => remove(machine.id)}>
                        Delete
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {canEdit && (
        <section className="card">
          <h2>Add machine</h2>
          <form className="inline-form" onSubmit={addMachine}>
            <input
              placeholder="Code (e.g. LEG-04)"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              required
            />
            <input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <select
              value={form.product_line}
              onChange={(e) => setForm({ ...form, product_line: e.target.value })}
            >
              <option>Legato</option>
              <option>Scoot</option>
              <option>ioWare</option>
              <option>iFactory AI</option>
            </select>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="robot_cell">robot_cell</option>
              <option value="amr">amr</option>
              <option value="iot_gateway">iot_gateway</option>
              <option value="cnc">cnc</option>
            </select>
            <input
              placeholder="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              required
            />
            <button className="btn" type="submit">
              Add
            </button>
          </form>
        </section>
      )}
    </>
  );
}
