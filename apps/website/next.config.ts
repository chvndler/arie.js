import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  pageExtensions: ['ts', 'tsx'],
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
