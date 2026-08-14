/**
 * Tiny in-memory pub/sub used by the Server-Sent Events endpoint.
 * Every connected browser holds one open HTTP response that we write to.
 */
const clients = new Set();

export function addClient(res) {
  clients.add(res);
  return () => clients.delete(res);
}

export function broadcast(event, payload) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    res.write(frame);
  }
}

export function clientCount() {
  return clients.size;
}
