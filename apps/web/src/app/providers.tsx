'use client';

import type { ReactNode } from 'react';
import { isServer, QueryClient, QueryClientProvider } from '@tanstack/react-query';

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // One extra try covers a network hiccup without hiding an API that is
      // down. A query that needs another value sets its own.
      queries: { retry: 1 },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

// The server needs a new client per request, so data never leaks between
// users. The browser keeps a single one for the whole tab.
function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
