import type { HealthResult } from './health-query';

export type StatusState = 'loading' | HealthResult | 'unreachable';

const statusMessages: Record<StatusState, string> = {
  loading: 'Verificando a API e o banco…',
  ok: 'API e banco ok',
  'database-unavailable': 'API ok, banco indisponível',
  unreachable: 'API inalcançável',
};

type StatusScreenProps = {
  state: StatusState;
};

export function StatusScreen({ state }: StatusScreenProps) {
  return (
    <main>
      <h1>Status</h1>
      {/* The live region is always rendered and only its text changes, so
          screen readers announce each new state. */}
      <p role="status">{statusMessages[state]}</p>
    </main>
  );
}
