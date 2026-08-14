import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.NODE_ENV = 'test';
process.env.DB_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ifactory-')), 'test.db');
process.env.SIMULATOR = 'off';

const { app } = await import('../src/server.js');
const { db } = await import('../src/db.js');
const bcrypt = (await import('bcryptjs')).default;

db.prepare('INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)').run(
  'admin@robotspace.in',
  'Plant Admin',
  bcrypt.hashSync('admin123', 10),
  'admin'
);

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

async function login() {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@robotspace.in', password: 'admin123' }),
  });
  assert.equal(res.status, 200);
  return (await res.json()).token;
}

test('health endpoint responds', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).status, 'ok');
});

test('login rejects bad credentials', async () => {
  const res = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@robotspace.in', password: 'wrong' }),
  });
  assert.equal(res.status, 401);
});

test('creating a machine requires a token', async () => {
  const res = await fetch(`${base}/api/machines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'X-1', name: 'X', product_line: 'Legato', type: 'robot_cell', location: 'A' }),
  });
  assert.equal(res.status, 401);
});

test('authenticated admin can create and read a machine', async () => {
  const token = await login();
  const create = await fetch(`${base}/api/machines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      code: 'LEG-99',
      name: 'Test Legato Cell',
      product_line: 'Legato',
      type: 'robot_cell',
      location: 'Test Bay',
    }),
  });
  assert.equal(create.status, 201);
  const machine = await create.json();

  const list = await fetch(`${base}/api/machines`);
  const machines = await list.json();
  assert.ok(machines.some((m) => m.code === 'LEG-99'));

  const detail = await (await fetch(`${base}/api/machines/${machine.id}`)).json();
  assert.equal(detail.code, 'LEG-99');
  assert.deepEqual(detail.telemetry, []);
});

test('duplicate machine code is rejected', async () => {
  const token = await login();
  const res = await fetch(`${base}/api/machines`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      code: 'LEG-99',
      name: 'Duplicate',
      product_line: 'Legato',
      type: 'robot_cell',
      location: 'Test Bay',
    }),
  });
  assert.equal(res.status, 409);
});

test('simulator tick produces telemetry and metrics', async () => {
  const { tick } = await import('../src/simulator.js');
  tick();
  const summary = await (await fetch(`${base}/api/metrics/summary`)).json();
  assert.equal(summary.machines.total, 1);
  assert.ok('availability_pct' in summary);
});

test('work order lifecycle', async () => {
  const token = await login();
  const created = await fetch(`${base}/api/work-orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ reference: 'WO-TEST', product: 'Bracket', quantity: 10 }),
  });
  assert.equal(created.status, 201);
  const order = await created.json();

  const patched = await fetch(`${base}/api/work-orders/${order.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status: 'in_progress', produced: 4 }),
  });
  const updated = await patched.json();
  assert.equal(updated.status, 'in_progress');
  assert.equal(updated.produced, 4);
});
