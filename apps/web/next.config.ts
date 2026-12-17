import type { NextConfig } from 'next';

// Server-only on purpose (no NEXT_PUBLIC_ prefix): the browser never learns
// the API address. The fallback is the API's port in development.
const apiUrl = process.env.API_URL ?? 'http://localhost:3001';

const nextConfig: NextConfig = {
  // Project instructions for agents live in the root CLAUDE.md, so `next dev`
  // must not write its own AGENTS.md into the app.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  // The browser only talks to this origin: /api/* is forwarded to the API,
  // so there is no CORS and the session cookie of phase 4 just works.
  rewrites() {
    return Promise.resolve([{ source: '/api/:path*', destination: `${apiUrl}/:path*` }]);
  },
};

export default nextConfig;
