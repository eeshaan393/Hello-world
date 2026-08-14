import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';

const EMPTY_FORM = { reference: '', product: '', machine_id: '', quantity: 100, due_date: '' };

export default function WorkOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [machines, setMachines] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  function load() {
    api('/work-orders').then(setOrders).catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
    api('/machines').then(setMachines).catch(() => {});
  }, []);

  const canEdit = ['admin', 'supervisor'].includes(user.role);

  async function create(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/work-orders', {
        method: 'POST',
        body: {
          ...form,
          quantity: Number(form.quantity),
          machine_id: form.machine_id ? Number(form.machine_id) : null,
          due_date: form.due_date || null,
        },
      });
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function setStatus(order, status) {
    try {
      await api(`/work-orders/${order.id}`, { method: 'PATCH', body: { status } });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <section className="card">
        <h2>Work orders</h2>
        {error && <p className="error">{error}</p>}
        <table>
          <thead>
            <tr>
              <th>Reference</th>
              <th>Product</th>
              <th>Machine</th>
              <th>Progress</th>
              <th>Status</th>
              <th>Due</th>
              {canEdit && <th />}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.reference}</td>
                <td>{order.product}</td>
                <td>{order.machine_code ?? '—'}</td>
                <td>
                  <progress value={order.produced} max={order.quantity} />{' '}
                  {order.produced}/{order.quantity}
                </td>
                <td>
                  <span className={`badge ${order.status}`}>{order.status}</span>
                </td>
                <td className="muted small">{order.due_date ?? '—'}</td>
                {canEdit && (
                  <td>
                    <button className="btn ghost small" onClick={() => setStatus(order, 'in_progress')}>
                      Start
                    </button>
                    <button className="btn ghost small" onClick={() => setStatus(order, 'done')}>
                      Complete
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {canEdit && (
        <section className="card">
          <h2>Create work order</h2>
          <form className="inline-form" onSubmit={create}>
            <input
              placeholder="Reference (WO-1005)"
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              required
            />
            <input
              placeholder="Product"
              value={form.product}
              onChange={(e) => setForm({ ...form, product: e.target.value })}
              required
            />
            <select
              value={form.machine_id}
              onChange={(e) => setForm({ ...form, machine_id: e.target.value })}
            >
              <option value="">Unassigned</option>
              {machines.map((machine) => (
                <option key={machine.id} value={machine.id}>
                  {machine.code}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              required
            />
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
            <button className="btn" type="submit">
              Create
            </button>
          </form>
        </section>
      )}
    </>
  );
}
