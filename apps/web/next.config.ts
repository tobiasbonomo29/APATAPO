import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@apatapo/shared'],
  typedRoutes: true,
};

export default config;
