import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@apatapo/shared'],
  typedRoutes: true,
  experimental: {
    // La foto del local (hasta 5 MB) se sube con una server action; el límite por defecto es 1 MB.
    serverActions: { bodySizeLimit: '6mb' },
  },
};

export default config;
