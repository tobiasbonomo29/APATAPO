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

/** Texto que muestra iOS al pedir acceso a Salud. Debe ser claro para la revisión de Apple. */
const TEXTO_PERMISO_SALUD =
  'APATAPO lee la cantidad de pasos que das para convertirlos en Patas que puedes canjear en comercios. No leemos otros datos de salud.';

/**
 * Google Sign-In en iOS necesita el "reversed client ID" del client de iOS como URL scheme.
 * Sin esa variable el plugin no se incluye (por ejemplo, antes de tener el proyecto de
 * Google Cloud del cliente).
 */
const googleIosUrlScheme = process.env.GOOGLE_IOS_URL_SCHEME;

/**
 * Claves del SDK móvil de Google Maps (sin costo por uso). En iOS, sin clave se usa Apple
 * Maps; en Android la clave es obligatoria para ver el mapa.
 */
const mapsIos = process.env.GOOGLE_MAPS_IOS_API_KEY;
const mapsAndroid = process.env.GOOGLE_MAPS_ANDROID_API_KEY;

const TEXTO_PERMISO_UBICACION =
  'APATAPO usa tu ubicación solo mientras usas la app, para mostrarte los locales cercanos. No guardamos tu ubicación.';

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
    usesAppleSignIn: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: variante.id,
    permissions: ['android.permission.health.READ_STEPS'],
    blockedPermissions: [
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.RECORD_AUDIO',
    ],
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-apple-authentication',
    ...(googleIosUrlScheme
      ? [
          ['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosUrlScheme }] as [
            string,
            unknown,
          ],
        ]
      : []),
    [
      '@kingstinct/react-native-healthkit',
      {
        NSHealthShareUsageDescription: TEXTO_PERMISO_SALUD,
        // Solo lectura: no escribimos en Salud.
        NSHealthUpdateUsageDescription: false,
        background: false,
      },
    ],
    'react-native-health-connect',
    ['expo-notifications', { color: '#1B6B4A' }],
    // Sube los source maps a Sentry en los builds de EAS (requiere SENTRY_AUTH_TOKEN en EAS).
    ...(process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
      ? [
          [
            '@sentry/react-native/expo',
            { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT },
          ] as [string, unknown],
        ]
      : []),
    [
      'expo-location',
      {
        locationWhenInUsePermission: TEXTO_PERMISO_UBICACION,
        // Sin ubicación en segundo plano ni sensores de movimiento: se quitan esos textos.
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        motionUsagePermission: false,
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: false,
      },
    ],
    [
      'react-native-maps',
      {
        ...(mapsIos ? { iosGoogleMapsApiKey: mapsIos } : {}),
        ...(mapsAndroid ? { androidGoogleMapsApiKey: mapsAndroid } : {}),
      },
    ],
    [
      'expo-build-properties',
      {
        // Health Connect requiere Android 9 (API 28) o superior para la app de Health Connect.
        android: { minSdkVersion: 28 },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    entorno,
    // Necesario para los tokens de Expo Notifications (proyecto de EAS del cliente).
    ...(process.env.EAS_PROJECT_ID ? { eas: { projectId: process.env.EAS_PROJECT_ID } } : {}),
    googleMapsIos: Boolean(mapsIos),
  },
});
