import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';

export const machinesRouter = Router();

const PRODUCT_LINES = ['Legato', 'Scoot', 'ioWare', 'iFactory AI'];
const TYPES = ['robot_cell', 'amr', 'iot_gateway', 'cnc'];

machinesRouter.get('/', (req, res) => {
  const { product_line: productLine, status } = req.query;
  const rows = db
    .prepare(`
      SELECT m.*,
             (SELECT COUNT(*) FROM alerts a WHERE a.machine_id = m.id AND a.acknowledged = 0) AS open_alerts,
             (SELECT t.temperature_c FROM telemetry t WHERE t.machine_id = m.id ORDER BY t.id DESC LIMIT 1) AS temperature_c,
             (SELECT t.battery_pct FROM telemetry t WHERE t.machine_id = m.id ORDER BY t.id DESC LIMIT 1) AS battery_pct,
             (SELECT t.cycle_time_s FROM telemetry t WHERE t.machine_id = m.id ORDER BY t.id DESC LIMIT 1) AS cycle_time_s
      FROM machines m
      WHERE (? IS NULL OR m.product_line = ?)
        AND (? IS NULL OR m.status = ?)
      ORDER BY m.code
    `)
    .all(productLine ?? null, productLine ?? null, status ?? null, status ?? null);
  res.json(rows);
});

machinesRouter.get('/:id', (req, res) => {
  const machine = db.prepare('SELECT * FROM machines WHERE id = ?').get(req.params.id);
  if (!machine) return res.status(404).json({ error: 'Machine not found' });

  const telemetry = db
    .prepare('SELECT * FROM telemetry WHERE machine_id = ? ORDER BY id DESC LIMIT 60')
    .all(machine.id)
    .reverse();
  const alerts = db
    .prepare('SELECT * FROM alerts WHERE machine_id = ? ORDER BY id DESC LIMIT 20')
    .all(machine.id);

  res.json({ ...machine, telemetry, alerts });
});

machinesRouter.post('/', requireAuth, requireRole('admin', 'supervisor'), (req, res) => {
  const { code, name, product_line: productLine, type, location } = req.body ?? {};
  if (!code || !name || !productLine || !type || !location) {
    return res.status(400).json({ error: 'code, name, product_line, type and location are required' });
  }
  if (!PRODUCT_LINES.includes(productLine)) {
    return res.status(400).json({ error: `product_line must be one of ${PRODUCT_LINES.join(', ')}` });
  }
  if (!TYPES.includes(type)) {
    return res.status(400).json({ error: `type must be one of ${TYPES.join(', ')}` });
  }
  if (db.prepare('SELECT 1 FROM machines WHERE code = ?').get(code)) {
    return res.status(409).json({ error: 'A machine with that code already exists' });
  }

  const info = db
    .prepare('INSERT INTO machines (code, name, product_line, type, location) VALUES (?, ?, ?, ?, ?)')
    .run(code, name, productLine, type, location);
  res.status(201).json(db.prepare('SELECT * FROM machines WHERE id = ?').get(info.lastInsertRowid));
});

machinesRouter.patch('/:id', requireAuth, requireRole('admin', 'supervisor'), (req, res) => {
  const machine = db.prepare('SELECT * FROM machines WHERE id = ?').get(req.params.id);
  if (!machine) return res.status(404).json({ error: 'Machine not found' });

  const next = {
    name: req.body?.name ?? machine.name,
    location: req.body?.location ?? machine.location,
    status: req.body?.status ?? machine.status,
  };
  db.prepare('UPDATE machines SET name = ?, location = ?, status = ? WHERE id = ?')
    .run(next.name, next.location, next.status, machine.id);
  res.json(db.prepare('SELECT * FROM machines WHERE id = ?').get(machine.id));
});

machinesRouter.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const info = db.prepare('DELETE FROM machines WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Machine not found' });
  res.status(204).end();
});
