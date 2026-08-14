import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { db, migrate } from './db.js';
import { addClient, clientCount } from './events.js';
import { startSimulator } from './simulator.js';
import { authRouter } from './routes/auth.js';
import { machinesRouter } from './routes/machines.js';
import { alertsRouter } from './routes/alerts.js';
import { workOrdersRouter } from './routes/workOrders.js';
import { metricsRouter } from './routes/metrics.js';

migrate();

export const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  const machines = db.prepare('SELECT COUNT(*) AS count FROM machines').get().count;
  res.json({ status: 'ok', machines, sse_clients: clientCount(), uptime_s: Math.round(process.uptime()) });
});

app.use('/api/auth', authRouter);
app.use('/api/machines', machinesRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/work-orders', workOrdersRouter);
app.use('/api/metrics', metricsRouter);

/** Live telemetry push over Server-Sent Events. */
app.get('/api/stream', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.flushHeaders();
  res.write(`event: ready\ndata: ${JSON.stringify({ at: new Date().toISOString() })}\n\n`);

  const remove = addClient(res);
  req.on('close', remove);
});

app.use((req, res) => res.status(404).json({ error: `No route for ${req.method} ${req.path}` }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = Number(process.env.PORT || 4000);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`iFactory Lite API listening on http://localhost:${PORT}`);
    if (process.env.SIMULATOR !== 'off') {
      startSimulator();
      console.log('Telemetry simulator started');
    }
  });
}
