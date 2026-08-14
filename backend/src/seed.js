import bcrypt from 'bcryptjs';
import { db, migrate } from './db.js';
import { tick } from './simulator.js';

migrate();

const users = [
  { email: 'admin@robotspace.in', name: 'Plant Admin', password: 'admin123', role: 'admin' },
  { email: 'supervisor@robotspace.in', name: 'Line Supervisor', password: 'super123', role: 'supervisor' },
  { email: 'operator@robotspace.in', name: 'Shop Operator', password: 'operator123', role: 'operator' },
];

// Machines mirror Robotspace's real product lines: Legato automation cells,
// Scoot autonomous mobile robots and ioWare IIoT gateways.
const machines = [
  ['LEG-01', 'Legato Pick & Place Cell', 'Legato', 'robot_cell', 'Assembly Line A'],
  ['LEG-02', 'Legato Palletising Cell', 'Legato', 'robot_cell', 'Packing Bay'],
  ['LEG-03', 'Legato Vision Inspection Cell', 'Legato', 'robot_cell', 'Quality Lab'],
  ['SCO-01', 'Scoot AMR 150', 'Scoot', 'amr', 'Raw Material Store'],
  ['SCO-02', 'Scoot AMR 500', 'Scoot', 'amr', 'Finished Goods'],
  ['IOW-01', 'ioWare Gateway - CNC Bank', 'ioWare', 'iot_gateway', 'Machining Shop'],
  ['IOW-02', 'ioWare Gateway - Press Shop', 'ioWare', 'iot_gateway', 'Press Shop'],
  ['CNC-07', 'VMC 850 (monitored by ioWare)', 'ioWare', 'cnc', 'Machining Shop'],
];

const workOrders = [
  ['WO-1001', 'Gearbox Housing', 'LEG-01', 500, "date('now', '+2 days')"],
  ['WO-1002', 'Pump Casing', 'LEG-02', 300, "date('now', '+3 days')"],
  ['WO-1003', 'Sensor Bracket', 'CNC-07', 800, "date('now', '+5 days')"],
  ['WO-1004', 'Valve Body', 'LEG-03', 250, "date('now', '+7 days')"],
];

db.exec('DELETE FROM telemetry; DELETE FROM alerts; DELETE FROM work_orders; DELETE FROM machines; DELETE FROM users;');

const insertUser = db.prepare(
  'INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)'
);
for (const user of users) {
  insertUser.run(user.email, user.name, bcrypt.hashSync(user.password, 10), user.role);
}

const insertMachine = db.prepare(
  'INSERT INTO machines (code, name, product_line, type, location) VALUES (?, ?, ?, ?, ?)'
);
for (const machine of machines) insertMachine.run(...machine);

for (const [reference, product, machineCode, quantity, dueExpr] of workOrders) {
  const machine = db.prepare('SELECT id FROM machines WHERE code = ?').get(machineCode);
  db.prepare(`
    INSERT INTO work_orders (reference, product, machine_id, quantity, status, due_date)
    VALUES (?, ?, ?, ?, 'planned', ${dueExpr})
  `).run(reference, product, machine.id, quantity);
}

// Pre-fill some history so charts are not empty on first load. Each batch is
// backdated by a minute so the production trend has real buckets.
const BATCHES = 25;
for (let batch = 0; batch < BATCHES; batch += 1) {
  const ids = tick().map((reading) => reading.machine_id);
  const minutesAgo = BATCHES - batch;
  db.prepare(`
    UPDATE telemetry
    SET recorded_at = datetime('now', ?)
    WHERE id > (SELECT MAX(id) FROM telemetry) - ?
  `).run(`-${minutesAgo} minutes`, ids.length);
}

console.log(`Seeded ${users.length} users, ${machines.length} machines, ${workOrders.length} work orders.`);
console.log('Login with admin@robotspace.in / admin123');
