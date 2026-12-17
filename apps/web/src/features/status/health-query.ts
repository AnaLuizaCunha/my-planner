import { useQuery } from '@tanstack/react-query';

// What /status can learn from a well-formed answer of the API.
export type HealthResult = 'ok' | 'database-unavailable';

const TIMEOUT_MS = 5000;

// Types vanish at runtime, so check what actually came over the network.
function isRecord(body: unknown): body is Record<string, unknown> {
  return typeof body === 'object' && body !== null;
}

function isHealthy(body: unknown): boolean {
  return isRecord(body) && body.status === 'ok' && body.database === 'ok';
}

function isDatabaseUnavailable(body: unknown): boolean {
  return isRecord(body) && body.status === 'degraded' && body.database === 'unavailable';
}

// A 200 or a 503 in the contract is an answer from the API. Anything else
// throws: network failure, timeout, or a body out of the contract, such as the
// proxy's own error page when the API is down.
async function fetchHealth({ signal }: { signal: AbortSignal }): Promise<HealthResult> {
  const response = await fetch('/api/health', {
    // fetch has no timeout of its own: abort after TIMEOUT_MS or when the
    // query is cancelled, whichever comes first.
    signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
  });
  if (response.status !== 200 && response.status !== 503) {
    throw new Error(`Unexpected status ${response.status}`);
  }

  const body: unknown = await response.json();
  if (response.status === 200 && isHealthy(body)) return 'ok';
  if (response.status === 503 && isDatabaseUnavailable(body)) return 'database-unavailable';
  throw new Error('Unexpected health response');
}

export function useHealthQuery() {
  return useQuery({ queryKey: ['health'], queryFn: fetchHealth });
}
