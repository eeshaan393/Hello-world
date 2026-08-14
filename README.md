# iFactory Lite — Robotspace shop-floor monitor

A deliberately small, fully working demo of the kind of software
[Robotspace](https://www.robotspace.in/) builds: a factory monitoring dashboard for their
**Legato** automation cells, **Scoot** autonomous mobile robots and **ioWare** IIoT gateways,
in the spirit of their **iFactory AI** manufacturing OS.

Machines stream telemetry → the API stores it in SQLite and raises alerts → a React dashboard
shows live KPIs, machine health, alerts and work-order progress.

```
 simulator (fake PLC/IIoT data)
        │  every 3s
        ▼
 Express API  ──►  SQLite (node:sqlite)
        │
        ├─ REST  /api/machines, /api/alerts, /api/work-orders, /api/metrics
        └─ SSE   /api/stream  ──►  React dashboard (Vite)
```

## Why no Directus?

Directus only supports Node 18/20/22 and needs a database driver that compiles native code, which
is why it refused to install on Node 24. Everything here runs on **plain Node with zero native
dependencies** — the database is `node:sqlite`, which ships inside Node itself, so `npm install`
can never fail on `node-gyp`. Same concepts (collections, REST API, roles, admin UI), ~600 lines
you can actually explain line by line.

## Requirements

Node **22.5 or newer** (Node 24 works — that is what this was developed against). Nothing else.

```bash
node -v
```

## Run it (two terminals)

**Terminal 1 — API**

```bash
cd backend
npm install
npm run seed     # creates users, 8 machines, 4 work orders, 25 min of history
npm start        # http://localhost:4000
```

**Terminal 2 — dashboard**

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173
```

Open http://localhost:5173.

### Demo logins

| Email | Password | Role | Can do |
| --- | --- | --- | --- |
| admin@robotspace.in | admin123 | admin | everything, incl. delete |
| supervisor@robotspace.in | super123 | supervisor | add machines, manage work orders |
| operator@robotspace.in | operator123 | operator | acknowledge alerts |

## Features

- **Live telemetry** pushed to the browser over Server-Sent Events (no polling loop, no WebSocket library).
- **Dashboard KPIs**: availability, units produced in the last hour, average cycle time, open alerts.
- **Machines**: list with live status/temperature/battery, filter by product line, detail page with charts, create/delete (role-gated).
- **Alerts**: automatically raised on high temperature, low AMR battery, unexpected stops and cycle-time drift; acknowledge from the UI.
- **Work orders**: create, track progress (the simulator increments produced units), start/complete.
- **Auth**: email + password, bcrypt hashes, JWT bearer tokens, three roles.
- **Tests**: `cd backend && npm test` (Node's built-in test runner, no Jest).

## API reference

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | – | Liveness + machine count |
| POST | `/api/auth/login` | – | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | token | Current user |
| GET | `/api/machines` | – | List (`?product_line=`, `?status=`) with latest readings |
| GET | `/api/machines/:id` | – | One machine + last 60 readings + alerts |
| POST | `/api/machines` | admin/supervisor | Create |
| PATCH | `/api/machines/:id` | admin/supervisor | Update name/location/status |
| DELETE | `/api/machines/:id` | admin | Delete |
| GET | `/api/alerts` | – | Recent alerts (`?open=true`) |
| POST | `/api/alerts/:id/acknowledge` | token | Acknowledge |
| GET | `/api/work-orders` | – | List with machine info |
| POST | `/api/work-orders` | admin/supervisor | Create |
| PATCH | `/api/work-orders/:id` | admin/supervisor | Update status/produced |
| DELETE | `/api/work-orders/:id` | admin | Delete |
| GET | `/api/metrics/summary` | – | Dashboard KPIs |
| GET | `/api/metrics/production?minutes=30` | – | Units + avg temperature per minute |
| GET | `/api/stream` | – | Server-Sent Events telemetry feed |

Quick check without the UI:

```bash
curl localhost:4000/api/metrics/summary
curl -X POST localhost:4000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@robotspace.in","password":"admin123"}'
curl -N localhost:4000/api/stream     # watch live events
```

## Repository layout

```
backend/
  src/db.js          SQLite connection + schema
  src/auth.js        JWT sign/verify middleware, role guard
  src/simulator.js   fake machine data + alert rules
  src/events.js      SSE subscriber list
  src/routes/*.js    one router per resource
  src/server.js      wires everything together
  src/seed.js        demo data
  test/api.test.js   integration tests
frontend/
  src/api.js             fetch wrapper (adds JWT)
  src/auth.jsx           React context for the logged-in user
  src/useLiveTelemetry.js  SSE hook
  src/pages/*.jsx        Dashboard, Machines, MachineDetail, Alerts, WorkOrders, Login
docs/LEARN.md        line-by-line walkthrough + interview prep
```

## Learning the code

Read [docs/LEARN.md](docs/LEARN.md) — it explains every concept used here (HTTP, REST, JWT, SQL,
React state, SSE) and walks through each file, with interview questions and answers.
