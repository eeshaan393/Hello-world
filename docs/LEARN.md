# LEARN.md — understand this project from zero

Read this top to bottom with the code open beside you. Nothing here assumes prior knowledge of
Node, React or SQL. Suggested pacing for a 6-hour study block:

| Time | Part |
| --- | --- |
| 0:00–0:45 | Part 1 & 2 — the mental model and the vocabulary |
| 0:45–2:00 | Part 3 — backend, file by file |
| 2:00–3:15 | Part 4 — frontend, file by file |
| 3:15–4:00 | Part 5 — trace one request end to end, out loud |
| 4:00–5:00 | Part 6 — do the exercises (change the code, break it, fix it) |
| 5:00–6:00 | Part 7 & 8 — Robotspace context + interview Q&A, rehearse the 2-minute pitch |

---

## Part 1 — What the app actually is

A factory has machines. Machines produce numbers (is it running? how hot? how fast is a cycle?
how full is the battery?). Somebody needs to see those numbers on a screen, get told when
something is wrong, and track how much of each order has been produced.

That is this app, and it is only four moving parts:

1. **A data generator** (`simulator.js`) that invents machine readings every 3 seconds. In a real
   plant this would be a PLC, an ioWare gateway or an MQTT broker sending real values. It is
   deliberately swappable — everything downstream does not care where the numbers came from.
2. **A database** (SQLite file `backend/data/ifactory.db`) that remembers those readings.
3. **An API server** (Express) that answers questions about the data over HTTP, and pushes new
   readings to any browser that is listening.
4. **A web dashboard** (React) that asks those questions and draws the answers.

```
 Simulator ──writes──► SQLite ──reads──► Express API ──HTTP JSON──► React ──renders──► Browser
                                              │
                                              └──Server-Sent Events──► React (live updates)
```

Say this out loud until it is natural. Every interview answer you give will be a zoom-in on one of
those four boxes.

---

## Part 2 — Vocabulary you need (10 minutes)

**Client / server.** The browser (client) asks; a program running somewhere (server) answers.
They talk over HTTP.

**HTTP request.** A method (`GET`, `POST`, `PATCH`, `DELETE`), a path (`/api/machines`), optional
headers (`Authorization: Bearer …`), and an optional body (JSON). The response has a status code
(200 OK, 201 Created, 401 Unauthorized, 404 Not Found, 500 Server error) and usually a JSON body.

**REST.** A convention for naming those paths after *resources* (nouns) and using the HTTP method
as the *verb*: `GET /api/machines` lists, `POST /api/machines` creates, `DELETE /api/machines/3`
removes. That is all "RESTful" means here.

**JSON.** Text format for data: `{"code":"LEG-01","status":"running"}`. Both sides speak it.

**Node.js.** JavaScript running outside the browser, on a server.

**npm.** Node's package manager. `package.json` lists dependencies; `npm install` downloads them
into `node_modules/`; `npm run <script>` runs a command from the `scripts` block.

**Express.** A tiny library that maps `METHOD + path` to a JavaScript function. That function gets
`req` (the request) and `res` (how you reply).

**Middleware.** A function that runs *before* your route handler and either passes control on
(`next()`) or answers early. `express.json()` parses the JSON body; `requireAuth` rejects requests
without a valid token. Think of them as security gates in a corridor.

**SQL / SQLite.** SQL is the language for asking a relational database questions
(`SELECT … FROM … WHERE …`). SQLite is a database that is just one file on disk — no server to
install. `node:sqlite` is SQLite built into Node itself.

**Table / row / column / primary key / foreign key.** A table is a spreadsheet
(`machines`). A row is one machine. `id` is the primary key (unique handle). `telemetry.machine_id`
is a foreign key — it points at `machines.id`, so every reading belongs to exactly one machine.

**Index.** A lookup structure that makes `WHERE machine_id = 4 ORDER BY recorded_at DESC` fast
instead of scanning every row.

**Hashing (bcrypt).** Passwords are never stored. We store a one-way scramble; at login we scramble
the typed password and compare. Even with the database file, nobody can read the passwords.

**JWT (JSON Web Token).** After a correct login the server hands out a signed string. The browser
sends it back with every request (`Authorization: Bearer <token>`). The server verifies the
signature with its secret, so it does not need to remember sessions — that is what "stateless"
means.

**React.** A library that turns *state* (plain JavaScript data) into HTML, and re-renders
automatically when the state changes. You never touch the DOM by hand.

**Component / props / hook.** A component is a function that returns markup (JSX). Props are its
arguments. Hooks are React functions starting with `use…`: `useState` holds data that can change,
`useEffect` runs side effects (like fetching) after a render.

**SSE (Server-Sent Events).** A single HTTP response the server never closes, over which it keeps
writing lines. The browser exposes it as `EventSource`. One-directional (server → browser), which
is exactly what a live dashboard needs, and far simpler than WebSockets.

**Vite.** The frontend dev server and bundler. It serves your React code instantly during
development and produces the optimised `dist/` folder for production. Its **proxy** forwards
`/api/*` calls from port 5173 to the backend on port 4000, so the browser thinks everything is one
site (and CORS never bites you).

**CORS.** A browser rule that blocks a page on origin A from calling origin B unless B says it is
allowed. `app.use(cors())` on the backend says "allowed"; the Vite proxy sidesteps the problem
entirely in development.

---

## Part 3 — The backend, file by file

### `backend/package.json`

- `"type": "module"` → we use modern `import`/`export` instead of `require`.
- `engines.node: ">=22.5"` → we depend on `node:sqlite`, which arrived in 22.5.
- Scripts: `start` (run the server), `dev` (restart on file change), `seed` (demo data),
  `test` (Node's own test runner).
- Only four dependencies, all pure JavaScript: `express`, `cors`, `jsonwebtoken`, `bcryptjs`
  (+`dotenv` for reading `.env`). **No native compilation = installs cannot fail.**

### `src/db.js` — the database

```js
export const db = new DatabaseSync(process.env.DB_FILE || …'ifactory.db');
```

`DatabaseSync` opens (or creates) the file. *Sync* means each query blocks until done — perfect for
SQLite because reads are microseconds, and it keeps the code free of `await` noise.

Two pragmas:
- `journal_mode = WAL` — write-ahead logging, so readers are not blocked by a writer.
- `foreign_keys = ON` — SQLite only enforces foreign keys when you ask it to.

`migrate()` runs `CREATE TABLE IF NOT EXISTS …` on every boot. That is a poor man's migration
system: safe to run repeatedly, and a fresh clone gets a valid schema with no extra step.

The five tables:

| Table | Holds | Key relationships |
| --- | --- | --- |
| `users` | login accounts + bcrypt hash + role | — |
| `machines` | one row per asset (Legato cell, Scoot AMR, ioWare gateway) | — |
| `telemetry` | one row per reading, every 3s per machine | `machine_id → machines.id` (CASCADE delete) |
| `alerts` | raised automatically by threshold rules | `machine_id → machines.id` |
| `work_orders` | production orders and their progress | `machine_id → machines.id` (SET NULL) |

`ON DELETE CASCADE` on telemetry means deleting a machine deletes its readings. `ON DELETE SET
NULL` on work orders means the order survives, just unassigned. Being able to justify those two
choices is a great interview moment.

### `src/auth.js` — who are you, and what may you do

- `signToken(user)` → JWT containing `sub` (user id), `email`, `role`, expiring in 8 hours.
- `requireAuth` → middleware: read `Authorization: Bearer …`, `jwt.verify` it, attach `req.user`,
  else `401`.
- `requireRole('admin','supervisor')` → middleware factory: returns a middleware that checks
  `req.user.role`, else `403`.

**401 vs 403:** 401 = I do not know who you are. 403 = I know you, you are not allowed.

### `src/routes/auth.js`

`POST /api/auth/login` looks up the user, `bcrypt.compareSync(password, hash)`, returns a token.
Note it returns the same generic `Invalid credentials` for unknown email *and* wrong password —
that avoids telling an attacker which emails exist.

`GET /api/auth/me` is how the frontend restores a session after a page refresh: the token is in
`localStorage`, so it asks the server "who does this token belong to?".

### `src/routes/machines.js`

The list query is worth reading twice:

```sql
SELECT m.*,
  (SELECT COUNT(*) FROM alerts a WHERE a.machine_id = m.id AND a.acknowledged = 0) AS open_alerts,
  (SELECT t.temperature_c FROM telemetry t WHERE t.machine_id = m.id ORDER BY t.id DESC LIMIT 1) AS temperature_c,
  …
WHERE (? IS NULL OR m.product_line = ?)
```

- Those inner `SELECT`s are **correlated subqueries**: for each machine, fetch its newest reading
  and count its open alerts, so the UI gets everything in one request.
- `(? IS NULL OR column = ?)` is the **optional filter** trick: pass `null` and the condition is
  always true, pass a value and it filters. One query serves all filter combinations.
- Every value is a `?` **parameter**, never string concatenation — that is what makes SQL injection
  impossible.

Validation happens before writing: required fields, `product_line`/`type` must be in the allowed
list, duplicate `code` → `409 Conflict`. Writes are guarded by `requireAuth` + `requireRole`, and
only `admin` may `DELETE`.

### `src/routes/alerts.js`, `workOrders.js`, `metrics.js`

Same shape, so once you understand one router you understand them all: a router per resource,
validation, parameterised SQL, correct status codes.

`metrics.js` is where SQL does the real work:
- `GROUP BY status` to count machines per state.
- `WHERE recorded_at >= datetime('now','-1 hour')` for the last-hour throughput.
- `strftime('%Y-%m-%dT%H:%M:00Z', recorded_at)` truncates a timestamp to the minute so
  `GROUP BY minute` gives one point per minute for the chart.

Aggregating in SQL rather than shipping 10 000 rows to the browser and summing them in JavaScript
is the single most important performance idea in the whole project.

### `src/simulator.js` — the fake factory

Every tick, for each machine:
1. `nextStatus()` — a tiny state machine: mostly keeps running, 5% chance of going down, a machine
   that is down has a 40% chance of recovering. Not random noise; it produces believable runs.
2. Build a reading (cycle time, units, temperature, and battery only for `type = 'amr'`).
3. Insert it, update the machine's current status, and add produced units to that machine's active
   work orders (`MIN(quantity, produced + ?)` so it can never overshoot).
4. Apply **alert rules**: temperature > 78 °C → warning, AMR battery < 20% → warning, status down →
   critical, cycle time > 9 s → info.
5. `broadcast('telemetry', …)` — hand the batch to every connected browser.

Thresholds are named constants at the top of the file precisely so you can point at them and say
"in production these would be per-machine configuration".

### `src/events.js` — the SSE broker

A `Set` of open HTTP responses. `broadcast` writes the SSE frame

```
event: telemetry
data: {"at":"…","readings":[…]}

```

(blank line = end of message) to each one. `addClient` returns a removal function that the route
calls when the browser disconnects — forget that and you leak memory, which is a great detail to
mention unprompted.

### `src/server.js` — wiring

Order matters and is the classic interview trap:

1. `cors()` and `express.json()` — run for every request.
2. `/api/health` — cheap liveness probe.
3. The four routers, mounted under their prefixes.
4. `/api/stream` — sets the SSE headers, sends a `ready` event, registers the client, removes it
   on `close`.
5. A catch-all `404` handler — reached only if nothing above matched.
6. The **error handler**, recognised by having *four* arguments `(err, req, res, next)`.

`if (process.env.NODE_ENV !== 'test')` guards `app.listen`, so tests can import `app` and start it
on a random free port instead.

### `src/seed.js`

Wipes the tables, inserts three users (hashing their passwords), eight machines named after real
Robotspace product lines, four work orders, then calls `tick()` 25 times and backdates each batch a
minute so the trend chart is populated on first load.

### `test/api.test.js`

Node's built-in runner (`node --test`) — no Jest, no config. It points `DB_FILE` at a temp file so
tests never touch your real database, turns the simulator off for determinism, starts the app on
port 0 (= "any free port"), and covers: health, bad login, missing token → 401, create + read a
machine, duplicate code → 409, metrics after a tick, and the work-order lifecycle.

`cd backend && npm test`

---

## Part 4 — The frontend, file by file

### `vite.config.js`

The proxy block is the whole reason the frontend can call `/api/machines` with no host name and no
CORS configuration in development.

### `src/main.jsx`

Mounts React into `<div id="root">`, wrapped in `BrowserRouter` (URL → page) and `AuthProvider`
(logged-in user available everywhere).

### `src/api.js`

One `api(path, {method, body})` helper: attaches the JWT from `localStorage`, sets the JSON header,
parses the response, and throws `new Error(data.error)` when the status is not OK. Because every
call funnels through here, error handling in components is a plain `try/catch`.

### `src/auth.jsx` — React Context

Context = a value any component can read without passing props down through every level. Here it
holds `{ user, loading, login(), logout() }`. On mount, if a token exists it calls `/auth/me` to
restore the session; a bad token is discarded. `useMemo` keeps the context value stable so children
do not re-render needlessly.

### `src/useLiveTelemetry.js` — a custom hook

A custom hook is just a function that uses other hooks and can be reused. This one opens an
`EventSource`, stores the latest batch in state, and — crucially — returns a cleanup function
`() => source.close()` from `useEffect`. Without that cleanup you would open a new stream on every
navigation.

Pages use `lastBatch` in their `useEffect` dependency array, so "new data arrived" automatically
triggers a refetch of the summary/list. That is the entire live-update mechanism.

### `src/App.jsx`

Layout, navigation and the route table. `RequireAuth` is a wrapper component that renders its
children only when a user exists, otherwise `<Navigate to="/login" />` — the standard React Router
way to protect a page. The LIVE/OFFLINE pill is driven by the SSE connection flag.

### The pages

- **Dashboard** — KPI cards, a Recharts line chart of the last 30 minutes, and a table of the most
  recent live readings.
- **Machines** — filterable table (each row links to the detail page) plus an add-machine form that
  is only rendered for admin/supervisor. Note the UI hides what the API also enforces: **client-side
  checks are UX, server-side checks are security.**
- **MachineDetail** — `useParams()` reads `:id` from the URL, then charts the last 60 readings and
  lists recent alerts.
- **Alerts** — open/all toggle and an Acknowledge button (`POST /alerts/:id/acknowledge`, then
  reload).
- **WorkOrders** — progress bars, status buttons, and a create form.
- **Login** — controlled inputs (`value` + `onChange` bound to state), submits to the auth context.

### `src/styles.css`

Hand-written CSS with variables (`--bg`, `--accent`), a flexbox top bar, and a
`grid-template-columns: repeat(auto-fit, minmax(180px, 1fr))` KPI grid that reflows on small
screens with no media query. No Tailwind, no component library — nothing you cannot explain.

---

## Part 5 — Trace one thing end to end (do this out loud)

**"What happens when a machine overheats?"**

1. `tick()` generates `temperature_c = 81.3` for LEG-02.
2. `INSERT INTO telemetry …` stores the reading.
3. `81.3 > TEMP_LIMIT (78)` → `INSERT INTO alerts (machine_id, 'warning', 'High temperature …')`.
4. `broadcast('telemetry', {readings})` writes an SSE frame to every open response.
5. In the browser, `useLiveTelemetry`'s listener fires and calls `setLastBatch(...)`.
6. State changed → React re-renders → `useEffect([lastBatch])` on the Dashboard refetches
   `/api/metrics/summary`.
7. `SELECT COUNT(*) FROM alerts WHERE acknowledged = 0` now returns one more.
8. The "Open alerts" KPI increments; the Alerts page shows the row.
9. The operator clicks Acknowledge → `POST /api/alerts/12/acknowledge` with the JWT →
   `requireAuth` verifies it → `UPDATE alerts SET acknowledged = 1` → the list reloads.

Now do the same narration for **login** and for **creating a work order**. If you can do all three
without notes, you can defend this project.

---

## Part 6 — Exercises (learn by breaking it)

1. Change `TEMP_LIMIT` to 60 and watch alerts flood in. Put it back.
2. Add a `vibration_mm_s` column to `telemetry`, generate it in the simulator, show it in the
   machine detail chart. (Delete `backend/data/` and re-seed after a schema change.)
3. Add `GET /api/machines/:id/downtime` returning how many readings had `status = 'down'` today.
   Hint: `SELECT COUNT(*) … WHERE status='down' AND recorded_at >= date('now')`.
4. Make the operator role unable to acknowledge `critical` alerts (server first, then hide the
   button in the UI).
5. Stop the backend while the dashboard is open — the pill should flip to OFFLINE. Explain why.
6. Remove `Authorization` from `api.js` and watch every write turn into 401. Put it back.
7. Add a test for the alerts acknowledge endpoint in `test/api.test.js`.

---

## Part 7 — Robotspace context

From [robotspace.in](https://www.robotspace.in/): founded in Hyderabad in 2013, an OEM with in-house
R&D and manufacturing, four product lines:

- **Legato** — one-stop automation platform: robotic assembly, inspection, packing, palletising,
  pick-and-place, sorting; gantries, linear actuators, vacuum, grippers, pneumatics.
- **iFactory AI** — "the manufacturing OS": production monitoring, automated planning and
  scheduling, quality data, manufacturing operations management (MES/MOM).
- **Scoot** — LIDAR/SLAM autonomous mobile robots, 50–500 kg payload, for material movement.
- **ioWare** — industrial IoT hardware that digitises existing machines.

This project is a miniature **iFactory AI**: it monitors Legato cells, Scoot AMRs and machines
behind ioWare gateways, raises alerts, and tracks production orders. Say exactly that in the
interview — it shows you researched the company rather than submitting a generic CRUD app.

Useful vocabulary to have straight:
- **OEE** = Availability × Performance × Quality. We compute the availability part
  (running assets ÷ total assets) and expose cycle time; extending to full OEE is the obvious
  "what would you do next".
- **MTTR / MTBF** — mean time to repair / between failures. Both are computable from the
  `alerts` + `telemetry` tables; a good answer to "how would you extend this?".
- **SLAM** — simultaneous localisation and mapping, how Scoot navigates without floor markers.
- **MES / MOM** — the software layer between ERP (orders, finance) and the machines.
- **PLC / SCADA / OPC-UA / MQTT / Modbus** — where real telemetry would come from. Our simulator
  stands in for exactly that layer, and swapping it for an MQTT subscriber would not change a
  single line of the API or UI.

---

## Part 8 — Interview questions and answers

**Pitch it in two minutes.**
"iFactory Lite is a shop-floor monitoring dashboard modelled on Robotspace's iFactory AI. A
simulator stands in for PLC/ioWare telemetry and writes readings to SQLite every three seconds; an
Express REST API serves machines, alerts, work orders and aggregated KPIs, and pushes live updates
over Server-Sent Events; a React dashboard shows availability, throughput and alerts in real time.
Auth is JWT with three roles. I deliberately kept the stack to Node with zero native dependencies
so it installs and runs anywhere in one command."

**Why SQLite, not Postgres?** Zero setup, one file, ideal for a demo and for edge deployment on a
factory PC. The SQL is standard, so moving to Postgres means swapping the driver and the connection
string; the queries barely change.

**Why `node:sqlite` and not an ORM?** No native build step (the original Directus/`node-gyp` failure
was exactly that), and writing the SQL by hand means I can explain every query. An ORM would help
on a bigger schema.

**Why SSE and not WebSockets?** The data only flows server → browser. SSE is plain HTTP, reconnects
automatically, and needs no library on either side. WebSockets would be the right call if the
browser had to send high-frequency messages back — e.g. teleoperating a Scoot.

**Why not polling?** Polling wastes requests when nothing changed and still adds latency. SSE
pushes the moment data exists. (Fallback answer: polling every 3s would work and is simpler to
debug; SSE is a strict improvement here.)

**How is auth secure?** Passwords are bcrypt-hashed with a salt, never stored or logged. The JWT is
signed with a server secret and expires in 8 hours; every protected route verifies it. Roles are
checked on the server — the hidden buttons in the UI are convenience, not security.

**What are the weaknesses?** The token lives in `localStorage` (vulnerable to XSS; an httpOnly
cookie plus CSRF protection is stronger), there is no refresh token, no rate limiting on login, no
input-validation library, telemetry grows forever without a retention policy, and SSE with one
process does not scale horizontally — you would need Redis pub/sub behind multiple instances.
Knowing your own gaps scores higher than pretending there are none.

**How would you scale to 1000 machines?** Batch inserts inside a transaction, retention/rollup
tables (per-minute and per-hour aggregates) or a time-series database, indexes on
`(machine_id, recorded_at)` (already there), pagination on list endpoints, and a message broker
(MQTT/Kafka) between the machines and the API.

**How would you deploy it?** `npm run build` in `frontend/` produces static files for any CDN or
nginx; the backend runs behind nginx/PM2 or in a container with the SQLite file on a volume;
`JWT_SECRET` comes from the environment, never from the repo.

**How did you test it?** Integration tests against a real HTTP server and a throwaway database —
they exercise routing, middleware, SQL and status codes together, which is where the bugs actually
are. Next step would be React Testing Library for the UI and Playwright for a browser smoke test.

**What was the hardest part / what did you learn?** Directus would not install on Node 24 (it
supports 18–22 and pulls native modules). Rather than fight version managers, I dropped the
dependency and used Node's built-in SQLite — smaller, faster to start, and it made the whole
project explainable. Choosing the boring, dependency-free option is a real engineering judgement
call, and it is the story to tell.

**What would you build next?** Full OEE, MTTR/MTBF, per-machine configurable thresholds,
email/Slack notifications, a maintenance-schedule module, historical shift reports, and an MQTT
ingest endpoint so real ioWare gateways could replace the simulator.
