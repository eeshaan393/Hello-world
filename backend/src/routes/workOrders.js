import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

export const workOrdersRouter = Router();

const STATUSES = ['planned', 'in_progress', 'done', 'cancelled'];

workOrdersRouter.get('/', (req, res) => {
  const rows = db
    .prepare(`
      SELECT w.*, m.name AS machine_name, m.code AS machine_code
      FROM work_orders w
      LEFT JOIN machines m ON m.id = w.machine_id
      ORDER BY
        CASE w.status WHEN 'in_progress' THEN 0 WHEN 'planned' THEN 1 ELSE 2 END,
        w.due_date
    `)
    .all();
  res.json(rows);
});

workOrdersRouter.post('/', requireAuth, requireRole('admin', 'supervisor'), (req, res) => {
  const { reference, product, machine_id: machineId, quantity, due_date: dueDate } = req.body ?? {};
  if (!reference || !product || !quantity) {
    return res.status(400).json({ error: 'reference, product and quantity are required' });
  }
  if (Number(quantity) <= 0) return res.status(400).json({ error: 'quantity must be positive' });
  if (db.prepare('SELECT 1 FROM work_orders WHERE reference = ?').get(reference)) {
    return res.status(409).json({ error: 'A work order with that reference already exists' });
  }
  if (machineId && !db.prepare('SELECT 1 FROM machines WHERE id = ?').get(machineId)) {
    return res.status(400).json({ error: 'machine_id does not exist' });
  }

  const info = db
    .prepare(`
      INSERT INTO work_orders (reference, product, machine_id, quantity, due_date)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(reference, product, machineId ?? null, Number(quantity), dueDate ?? null);
  res.status(201).json(db.prepare('SELECT * FROM work_orders WHERE id = ?').get(info.lastInsertRowid));
});

workOrdersRouter.patch('/:id', requireAuth, requireRole('admin', 'supervisor'), (req, res) => {
  const order = db.prepare('SELECT * FROM work_orders WHERE id = ?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Work order not found' });

  const status = req.body?.status ?? order.status;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${STATUSES.join(', ')}` });
  }
  const produced = req.body?.produced ?? order.produced;

  db.prepare('UPDATE work_orders SET status = ?, produced = ? WHERE id = ?')
    .run(status, Math.min(Number(produced), order.quantity), order.id);
  res.json(db.prepare('SELECT * FROM work_orders WHERE id = ?').get(order.id));
});

workOrdersRouter.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const info = db.prepare('DELETE FROM work_orders WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Work order not found' });
  res.status(204).end();
});
