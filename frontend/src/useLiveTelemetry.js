import { useEffect, useState } from 'react';

/**
 * Subscribes to the backend's Server-Sent Events stream and returns the most
 * recent telemetry batch plus a connection flag.
 */
export function useLiveTelemetry() {
  const [lastBatch, setLastBatch] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const source = new EventSource('/api/stream');
    source.addEventListener('ready', () => setConnected(true));
    source.addEventListener('telemetry', (event) => {
      setLastBatch(JSON.parse(event.data));
    });
    source.onerror = () => setConnected(false);
    return () => source.close();
  }, []);

  return { lastBatch, connected };
}
