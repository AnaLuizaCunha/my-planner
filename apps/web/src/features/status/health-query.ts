import { useQuery } from '@tanstack/react-query';

type Health = { status: 'ok' };

const TIMEOUT_MS = 5000;

// Types vanish at runtime, so check what actually came over the network.
function isHealth(body: unknown): body is Health {
  return typeof body === 'object' && body !== null && 'status' in body && body.status === 'ok';
}

// Throws on network failure, timeout and any answer that is not a 200 with
// `{ status: 'ok' }`, such as the proxy's own error page when the API is down.
async function fetchHealth({ signal }: { signal: AbortSignal }): Promise<Health> {
  const response = await fetch('/api/health', {
    // fetch has no timeout of its own: abort after TIMEOUT_MS or when the
    // query is cancelled, whichever comes first.
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (response.status !== 200) {
    throw new Error(`Unexpected status ${response.status}`);
  }

  const body: unknown = await response.json();
  if (!isHealth(body)) {
    throw new Error('Unexpected health response');
  }
  return body;
}

export function useHealthQuery() {
  return useQuery({ queryKey: ['health'], queryFn: fetchHealth });
}
