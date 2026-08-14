import { Router } from 'express';
import { db } from '../db.js';

export const metricsRouter = Router();

/** Headline KPIs for the dashboard: availability, throughput, alert load. */
metricsRouter.get('/summary', (req, res) => {
  const machines = db
    .prepare(`
      SELECT status, COUNT(*) AS count FROM machines GROUP BY status
    `)
    .all();
  const byStatus = Object.fromEntries(machines.map((row) => [row.status, row.count]));
  const total = machines.reduce((sum, row) => sum + row.count, 0);
  const running = byStatus.running ?? 0;

  const production = db
    .prepare(`
      SELECT COALESCE(SUM(units_produced), 0) AS units,
             COALESCE(AVG(cycle_time_s), 0) AS avg_cycle_time_s
      FROM telemetry
      WHERE recorded_at >= datetime('now', '-1 hour')
    `)
    .get();

  const openAlerts = db
    .prepare(`SELECT COUNT(*) AS count FROM alerts WHERE acknowledged = 0`)
    .get().count;

  const orders = db
    .prepare(`SELECT status, COUNT(*) AS count FROM work_orders GROUP BY status`)
    .all();

  res.json({
    machines: { total, running, idle: byStatus.idle ?? 0, down: byStatus.down ?? 0 },
    availability_pct: total ? Number(((running / total) * 100).toFixed(1)) : 0,
    units_last_hour: production.units,
    avg_cycle_time_s: Number(production.avg_cycle_time_s.toFixed(2)),
    open_alerts: openAlerts,
    work_orders: Object.fromEntries(orders.map((row) => [row.status, row.count])),
  });
});

/** Production trend used by the dashboard chart (last N minutes, per minute). */
metricsRouter.get('/production', (req, res) => {
  const minutes = Math.min(Number(req.query.minutes) || 30, 240);
  const rows = db
    .prepare(`
      SELECT strftime('%Y-%m-%dT%H:%M:00Z', recorded_at) AS minute,
             SUM(units_produced) AS units,
             ROUND(AVG(temperature_c), 1) AS avg_temperature_c
      FROM telemetry
      WHERE recorded_at >= datetime('now', ?)
      GROUP BY minute
      ORDER BY minute
    `)
    .all(`-${minutes} minutes`);
  res.json(rows);
});
