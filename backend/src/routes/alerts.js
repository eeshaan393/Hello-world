import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

export const alertsRouter = Router();

alertsRouter.get('/', (req, res) => {
  const onlyOpen = req.query.open === 'true';
  const rows = db
    .prepare(`
      SELECT a.*, m.name AS machine_name, m.code AS machine_code
      FROM alerts a
      JOIN machines m ON m.id = a.machine_id
      WHERE (? = 0 OR a.acknowledged = 0)
      ORDER BY a.id DESC
      LIMIT 100
    `)
    .all(onlyOpen ? 1 : 0);
  res.json(rows);
});

alertsRouter.post('/:id/acknowledge', requireAuth, (req, res) => {
  const info = db.prepare('UPDATE alerts SET acknowledged = 1 WHERE id = ?').run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Alert not found' });
  res.json(db.prepare('SELECT * FROM alerts WHERE id = ?').get(req.params.id));
});
