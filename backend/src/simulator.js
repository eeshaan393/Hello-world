import { db } from './db.js';
import { broadcast } from './events.js';

const TICK_MS = Number(process.env.SIMULATOR_INTERVAL_MS || 3000);

const TEMP_LIMIT = 78;
const BATTERY_LIMIT = 20;
const CYCLE_LIMIT = 9;

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function nextStatus(current) {
  const roll = Math.random();
  if (current === 'down') return roll < 0.4 ? 'running' : 'down';
  if (roll < 0.05) return 'down';
  if (roll < 0.15) return 'idle';
  return 'running';
}

const insertTelemetry = () =>
  db.prepare(`
    INSERT INTO telemetry (machine_id, status, cycle_time_s, units_produced, temperature_c, battery_pct)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

const insertAlert = () =>
  db.prepare(`INSERT INTO alerts (machine_id, severity, message) VALUES (?, ?, ?)`);

/** One simulation step: produce a telemetry row per machine and raise alerts. */
export function tick() {
  const machines = db.prepare('SELECT * FROM machines').all();
  const telemetryStmt = insertTelemetry();
  const alertStmt = insertAlert();
  const readings = [];

  for (const machine of machines) {
    const status = nextStatus(machine.status);
    const isMobile = machine.type === 'amr';
    const reading = {
      machine_id: machine.id,
      status,
      cycle_time_s: Number(randomBetween(4, 10).toFixed(2)),
      units_produced: status === 'running' ? Math.round(randomBetween(1, 6)) : 0,
      temperature_c: Number(randomBetween(45, 85).toFixed(1)),
      battery_pct: isMobile ? Number(randomBetween(12, 100).toFixed(1)) : null,
    };

    telemetryStmt.run(
      reading.machine_id,
      reading.status,
      reading.cycle_time_s,
      reading.units_produced,
      reading.temperature_c,
      reading.battery_pct
    );
    db.prepare('UPDATE machines SET status = ? WHERE id = ?').run(status, machine.id);

    if (status === 'running') {
      db.prepare(`
        UPDATE work_orders
        SET produced = MIN(quantity, produced + ?),
            status = CASE WHEN produced + ? >= quantity THEN 'done' ELSE 'in_progress' END
        WHERE machine_id = ? AND status IN ('planned', 'in_progress')
      `).run(reading.units_produced, reading.units_produced, machine.id);
    }

    if (reading.temperature_c > TEMP_LIMIT) {
      alertStmt.run(machine.id, 'warning', `High temperature ${reading.temperature_c}°C on ${machine.name}`);
    }
    if (reading.battery_pct !== null && reading.battery_pct < BATTERY_LIMIT) {
      alertStmt.run(machine.id, 'warning', `${machine.name} battery low at ${reading.battery_pct}%`);
    }
    if (status === 'down') {
      alertStmt.run(machine.id, 'critical', `${machine.name} stopped unexpectedly`);
    }
    if (reading.cycle_time_s > CYCLE_LIMIT) {
      alertStmt.run(machine.id, 'info', `${machine.name} cycle time drifted to ${reading.cycle_time_s}s`);
    }

    readings.push({ ...reading, code: machine.code, name: machine.name });
  }

  broadcast('telemetry', { at: new Date().toISOString(), readings });
  return readings;
}

export function startSimulator() {
  const timer = setInterval(tick, TICK_MS);
  timer.unref?.();
  return () => clearInterval(timer);
}
