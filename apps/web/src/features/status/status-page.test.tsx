import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/test/msw-server';
import { StatusPage } from './status-page';

function renderStatusPage() {
  // A fresh client per test, so no cache leaks between tests and a failure
  // shows at once instead of after the app's retry.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <StatusPage />
    </QueryClientProvider>,
  );
}

describe('StatusPage', () => {
  it('shows that it is checking the API while the request is pending', async () => {
    let requested = false;
    server.use(
      http.get('/api/health', async () => {
        requested = true;
        await delay('infinite');
      }),
    );

    renderStatusPage();

    // The request must be on its way, or "checking" would be a lie.
    await vi.waitFor(() => expect(requested).toBe(true));
    expect(screen.getByText('Verificando a API…')).toBe(screen.getByRole('status'));
  });

  it('shows that the API is ok when it answers with status ok', async () => {
    server.use(http.get('/api/health', () => HttpResponse.json({ status: 'ok' })));

    renderStatusPage();

    expect(await screen.findByText('API ok')).toBe(screen.getByRole('status'));
  });

  describe('shows that the API is unreachable', () => {
    it('when the network fails', async () => {
      server.use(http.get('/api/health', () => HttpResponse.error()));

      renderStatusPage();

      expect(await screen.findByText('API inalcançável')).toBe(screen.getByRole('status'));
    });

    it('when the answer is not in the expected format', async () => {
      server.use(http.get('/api/health', () => HttpResponse.json({ foo: 'bar' })));

      renderStatusPage();

      expect(await screen.findByText('API inalcançável')).toBe(screen.getByRole('status'));
    });

    it('when the proxy answers with its own error page', async () => {
      server.use(
        http.get('/api/health', () => HttpResponse.text('Internal Server Error', { status: 500 })),
      );

      renderStatusPage();

      expect(await screen.findByText('API inalcançável')).toBe(screen.getByRole('status'));
    });
  });
});
