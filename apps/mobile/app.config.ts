import type { ConfigContext, ExpoConfig } from 'expo/config';

type Entorno = 'development' | 'staging' | 'production';

const entorno = (process.env.APP_ENV ?? 'development') as Entorno;

/**
 * Identificadores por entorno.
 *
 * Plan B del Hito 1 (ver docs/arquitectura.md): mientras la cuenta de Apple Developer del
 * cliente no esté lista, development y staging se firman con la cuenta provisoria usando
 * `cl.apatapo.app.dev`. El definitivo `cl.apatapo.app` solo se usa en la cuenta del cliente.
 */
const variantes: Record<Entorno, { nombre: string; id: string }> = {
  development: { nombre: 'APATAPO Dev', id: 'cl.apatapo.app.dev' },
  staging: { nombre: 'APATAPO Staging', id: 'cl.apatapo.app.dev' },
  production: { nombre: 'APATAPO', id: 'cl.apatapo.app' },
};

const variante = variantes[entorno];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: variante.nombre,
  slug: 'apatapo',
  scheme: 'apatapo',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: variante.id,
    supportsTablet: false,
  },
  android: {
    package: variante.id,
  },
  plugins: ['expo-router', 'expo-status-bar'],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    entorno,
  },
});
