import * as Sentry from '@sentry/react-native';
import Constants from 'expo-constants';
import PostHog from 'posthog-react-native';

/**
 * Errores (Sentry) y analítica (PostHog). Las dos se activan solo si sus variables públicas
 * están cargadas en el build; sin ellas la app funciona igual y no envía nada.
 *
 * Privacidad: solo se identifica a la persona con su id interno (UUID). No se envían
 * nombre, celular, correo, fecha de nacimiento, ubicación ni datos de salud, y PostHog
 * no captura pantallas ni toques automáticamente: solo los eventos de abajo.
 */

const entorno = (Constants.expoConfig?.extra?.entorno as string | undefined) ?? 'development';
const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const posthogHost = process.env.EXPO_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com';

if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: entorno,
    sendDefaultPii: false,
    tracesSampleRate: entorno === 'production' ? 0.1 : 1,
    // Sin capturas de pantalla ni grabación de sesión: pueden mostrar datos personales.
    attachScreenshot: false,
    attachViewHierarchy: false,
  });
}

const posthog = posthogKey
  ? new PostHog(posthogKey, {
      host: posthogHost,
      captureAppLifecycleEvents: false,
      personProfiles: 'identified_only',
      enableSessionReplay: false,
    })
  : null;

/** Los cinco eventos acordados (CLAUDE.md, sección 3). */
export type Evento = 'registro' | 'permiso_salud' | 'sync' | 'canje_iniciado' | 'canje_validado';

export function registrarEvento(
  evento: Evento,
  propiedades?: Record<string, string | number | boolean>,
) {
  posthog?.capture(evento, { entorno, ...propiedades });
}

export function identificar(perfilId: string | null) {
  if (perfilId) {
    posthog?.identify(perfilId);
    Sentry.setUser({ id: perfilId });
  } else {
    posthog?.reset();
    Sentry.setUser(null);
  }
}

export function reportarError(e: unknown) {
  if (sentryDsn) Sentry.captureException(e);
}

/** Envuelve el layout raíz para capturar errores de render (no hace nada sin DSN). */
export const conObservabilidad = Sentry.wrap;
