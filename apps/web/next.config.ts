import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Project instructions for agents live in the root CLAUDE.md, so `next dev`
  // must not write its own AGENTS.md into the app.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
