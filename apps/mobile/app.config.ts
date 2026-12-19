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

/** Proyecto de EAS (organización apatapos-team). No es secreto: identifica el proyecto. */
const EAS_PROJECT_ID = 'bf286dc6-8d2d-4a7d-808e-b23b96ba1ae5';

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
  // Organización de Expo dueña del proyecto EAS (builds, updates y credenciales).
  owner: 'apatapos-team',
  scheme: 'apatapo',
  // Versión visible en las tiendas. El número de build lo incrementa EAS (appVersionSource: remote).
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/icon.png',
  // EAS Update: los cambios de JS llegan sin pasar por la tienda. Con la política
  // fingerprint, cada update solo se aplica a builds con el mismo código nativo.
  runtimeVersion: { policy: 'fingerprint' },
  updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
  ios: {
    bundleIdentifier: variante.id,
    supportsTablet: false,
    usesAppleSignIn: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // La app está solo en español: así los diálogos del sistema también salen en español.
      CFBundleDevelopmentRegion: 'es',
      CFBundleLocalizations: ['es'],
    },
    // Manifiesto de privacidad que exige Apple: motivos de uso de APIs sensibles que usan
    // React Native y las librerías (almacenamiento local, fechas de archivos, tiempo de
    // arranque y espacio en disco). No se rastrea a nadie ni se comparten datos con terceros
    // para publicidad.
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
          NSPrivacyAccessedAPITypeReasons: ['C617.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime',
          NSPrivacyAccessedAPITypeReasons: ['35F9.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace',
          NSPrivacyAccessedAPITypeReasons: ['E174.1'],
        },
      ],
    },
  },
  android: {
    package: variante.id,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      monochromeImage: './assets/monochrome-icon.png',
      backgroundColor: '#C6F432',
    },
    permissions: ['android.permission.health.READ_STEPS'],
    blockedPermissions: [
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.RECORD_AUDIO',
      // La app no lee ni escribe archivos del teléfono.
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
    ],
    // Sin respaldo automático: la sesión guardada no debe restaurarse en otro teléfono.
    allowBackup: false,
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    [
      'expo-splash-screen',
      { image: './assets/splash-icon.png', imageWidth: 120, backgroundColor: '#FAF7F0' },
    ],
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
    // Color de acento de la marca (tokens.color.acento en packages/shared).
    ['expo-notifications', { color: '#2E6B00', icon: './assets/notification-icon.png' }],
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
    // Necesario para EAS Build, EAS Update y los tokens de Expo Notifications.
    eas: { projectId: EAS_PROJECT_ID },
    googleMapsIos: Boolean(mapsIos),
    googleMapsAndroid: Boolean(mapsAndroid),
  },
});
