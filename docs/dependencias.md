# Dependencias de terceros

Registro obligatorio antes de agregar cualquier librería (ver CLAUDE.md, sección 10).
Licencias aceptadas sin consulta: MIT, Apache 2.0, BSD, ISC. Copyleft fuerte (GPL, AGPL), con costo o que obligue a publicar código: consultar antes.

Estado: `propuesta` (registrada, pendiente de aprobación), `aprobada` (aprobada, todavía no instalada), `instalada` (en el repo).

## Herramientas de desarrollo (raíz del monorepo)

Solo se usan en desarrollo y CI; no se incluyen en la app ni en la web.

| Librería               | Versión | Licencia   | Costo | Uso                                                         | Estado    | Notas                                                               |
| ---------------------- | ------- | ---------- | ----- | ----------------------------------------------------------- | --------- | ------------------------------------------------------------------- |
| typescript             | 6.0.3   | Apache-2.0 | No    | Compilador y chequeo de tipos                               | instalada | Se fija en 6.0 porque typescript-eslint 8.74 pide `<6.1.0`.         |
| eslint                 | 10.16.0 | MIT        | No    | Lint                                                        | instalada |                                                                     |
| @eslint/js             | 10.0.1  | MIT        | No    | Reglas recomendadas de ESLint                               | instalada |                                                                     |
| typescript-eslint      | 8.74.0  | MIT        | No    | Lint para TypeScript                                        | instalada |                                                                     |
| eslint-config-prettier | 10.1.9  | MIT        | No    | Desactiva reglas de ESLint que chocan con Prettier          | instalada |                                                                     |
| globals                | 17.15.0 | MIT        | No    | Definición de globals para ESLint                           | instalada |                                                                     |
| prettier               | 3.10.1  | MIT        | No    | Formato de código                                           | instalada |                                                                     |
| @types/node            | 24.19.4 | MIT        | No    | Tipos de Node                                               | instalada |                                                                     |
| vitest                 | 5.1.2   | MIT        | No    | Tests (packages/shared y supabase/tests)                    | instalada |                                                                     |
| vite                   | 8.4.2   | MIT        | No    | Peer de vitest (packages/shared y supabase/tests)           | instalada | Explícita porque `auto-install-peers=false` no la instala sola.     |
| supabase               | 3.5.0   | MIT        | No    | Supabase CLI: base local, migraciones y generación de tipos | instalada | Descarga el binario del CLI. Requiere Docker para `supabase start`. |

## App móvil (apps/mobile)

| Librería                                  | Versión | Licencia | Costo                                                    | Uso                                                                                       | Estado    | Notas                                                                                                                       |
| ----------------------------------------- | ------- | -------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------------------------------- |
| expo                                      | 58.1.2  | MIT      | No                                                       | SDK de Expo                                                                               | instalada | Versiones del resto de paquetes `expo-*` alineadas con `expo install`.                                                      |
| expo-router                               | 58.0.35 | MIT      | No                                                       | Navegación por archivos                                                                   | instalada |                                                                                                                             |
| expo-dev-client                           | 58.0.22 | MIT      | No                                                       | Development builds (necesario para HealthKit y Health Connect)                            | instalada |                                                                                                                             |
| expo-constants                            | 58.0.16 | MIT      | No                                                       | Leer la configuración del entorno en runtime                                              | instalada |                                                                                                                             |
| expo-linking                              | 58.0.17 | MIT      | No                                                       | Deep links (requerido por expo-router)                                                    | instalada |                                                                                                                             |
| expo-status-bar                           | 58.0.6  | MIT      | No                                                       | Barra de estado                                                                           | instalada |                                                                                                                             |
| expo-build-properties                     | 58.0.12 | MIT      | No                                                       | Fijar minSdkVersion que pide Health Connect                                               | instalada |                                                                                                                             |
| expo-apple-authentication                 | 58.0.3  | MIT      | No                                                       | Sign in with Apple nativo (iOS)                                                           | instalada |                                                                                                                             |
| expo-crypto                               | 58.0.9  | MIT      | No                                                       | Nonce del login con Apple                                                                 | instalada |                                                                                                                             |
| expo-application                          | 58.1.2  | MIT      | No                                                       | Identificador del dispositivo (regla un dispositivo por cuenta)                           | instalada | Usa identifierForVendor (iOS) y ANDROID_ID; no requiere permisos.                                                           |
| @react-native-google-signin/google-signin | 17.0.0  | MIT      | No                                                       | Google Sign-In nativo                                                                     | instalada | Versión gratuita (MIT). No usar la variante paga "Universal Sign In".                                                       |
| @supabase/supabase-js                     | 2.120.0 | MIT      | No                                                       | Cliente de Supabase (auth, RPC)                                                           | instalada |                                                                                                                             |
| @react-native-async-storage/async-storage | 2.2.0   | MIT      | No                                                       | Persistencia de la sesión de Supabase                                                     | instalada | Recomendado por Supabase para Expo.                                                                                         |
| @kingstinct/react-native-healthkit        | 16.2.0  | MIT      | No                                                       | Lectura de pasos en iOS (HealthKit)                                                       | instalada | Config plugin incluido. Filtra `HKWasUserEntered` para descartar pasos ingresados a mano.                                   |
| react-native-nitro-modules                | 0.37.2  | MIT      | No                                                       | Dependencia nativa requerida por @kingstinct/react-native-healthkit v16                   | instalada |                                                                                                                             |
| react-native-health-connect               | 4.1.3   | MIT      | No                                                       | Lectura de pasos en Android (Health Connect)                                              | instalada | v4 incluye su config plugin (permisos y pantalla de política de privacidad). Expone `dataOrigin` y `recordingMethod`.       |
| react-native-svg                          | 15.16.0 | MIT      | No                                                       | Anillo de pasos                                                                           | instalada |                                                                                                                             |
| @expo/vector-icons                        | 15.1.1  | MIT      | No                                                       | Íconos de las pestañas                                                                    | instalada |                                                                                                                             |
| react                                     | 19.3.0  | MIT      | No                                                       | UI                                                                                        | instalada | Misma versión en app y web (monorepo hoisted).                                                                              |
| react-native                              | 0.88.2  | MIT      | No                                                       | UI nativa                                                                                 | instalada |                                                                                                                             |
| react-native-safe-area-context            | 5.11.1  | MIT      | No                                                       | Áreas seguras                                                                             | instalada |                                                                                                                             |
| react-native-screens                      | 4.31.0  | MIT      | No                                                       | Pantallas nativas (requerido por expo-router)                                             | instalada |                                                                                                                             |
| @types/react                              | 19.3.3  | MIT      | No                                                       | Tipos de React (desarrollo)                                                               | instalada |                                                                                                                             |
| react-native-maps                         | 1.29.11 | MIT      | No                                                       | Mapa de comercios (Google Maps SDK móvil, sin costo por uso; Apple Maps en iOS sin clave) | instalada | Claves por variables de entorno del build.                                                                                  |
| expo-location                             | 58.0.24 | MIT      | No                                                       | Ubicación solo mientras se usa la app, para buscar locales cercanos                       | instalada | Sin ubicación en segundo plano; no se guarda.                                                                               |
| expo-notifications                        | 58.1.11 | MIT      | No                                                       | Avisos push (Expo Notifications) y canal de Android                                       | instalada | Envío gratuito por el servicio push de Expo. Arrastra badgin 1.2.3, abort-controller 3.0.0 y event-target-shim 5.0.1 (MIT). |
| expo-updates                              | 58.0.23 | MIT      | No                                                       | Actualizaciones de JS por EAS Update (canales staging y production)                       | instalada | runtimeVersion con política fingerprint: un update solo llega a builds con el mismo código nativo.                          |
| @sentry/react-native                      | 8.28.1  | MIT      | Plan gratuito (Developer); costo si se supera el volumen | Reporte de errores (stack fijado en CLAUDE.md)                                            | instalada | Sin PII, sin capturas ni grabación de sesión. Solo se activa con `EXPO_PUBLIC_SENTRY_DSN`.                                  |
| posthog-react-native                      | 5.0.2   | MIT      | Plan gratuito (1M eventos/mes); costo si se supera       | Analítica de los 5 eventos acordados (stack fijado en CLAUDE.md)                          | instalada | Sin autocaptura ni session replay; se identifica solo con el UUID. Solo se activa con `EXPO_PUBLIC_POSTHOG_KEY`.            |

### Alternativas descartadas

| Librería            | Versión | Licencia | Motivo                                                                                                                   |
| ------------------- | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| react-native-health | 1.19.0  | MIT      | Sin publicaciones desde octubre de 2024; API basada en callbacks, sin tipos de primera clase ni config plugin mantenido. |
| expo-health-connect | 0.1.1   | MIT      | Deprecado: se integró en react-native-health-connect v4. Se usa el plugin de esa librería.                               |

## Web (apps/web)

| Librería                       | Versión         | Licencia | Costo | Uso                                                                             | Estado    | Notas                        |
| ------------------------------ | --------------- | -------- | ----- | ------------------------------------------------------------------------------- | --------- | ---------------------------- |
| next                           | 16.4.6          | MIT      | No    | Framework web (panel y backoffice)                                              | instalada |                              |
| react                          | 19.3.0          | MIT      | No    | UI                                                                              | instalada | Fijada igual que en la app.  |
| react-dom                      | 19.3.0          | MIT      | No    | UI                                                                              | instalada |                              |
| @supabase/ssr                  | 0.12.7          | MIT      | No    | Sesión de Supabase con cookies en Next.js (proxy, Server Components y acciones) | instalada |                              |
| @supabase/supabase-js          | 2.120.0         | MIT      | No    | Cliente de Supabase (RPC de backoffice y panel)                                 | instalada | Misma versión que en la app. |
| @types/react, @types/react-dom | 19.3.3 / 19.3.0 | MIT      | No    | Tipos (desarrollo)                                                              | instalada |                              |

## Compartidas (packages/shared)

| Librería | Versión | Licencia | Costo | Uso                                                  | Estado    | Notas |
| -------- | ------- | -------- | ----- | ---------------------------------------------------- | --------- | ----- |
| zod      | 4.6.7   | MIT      | No    | Validación de formularios compartida entre app y web | instalada |       |

## Backend (supabase)

| Librería                           | Versión | Licencia   | Costo | Uso                                                                            | Estado    | Notas                         |
| ---------------------------------- | ------- | ---------- | ----- | ------------------------------------------------------------------------------ | --------- | ----------------------------- |
| @electric-sql/pglite               | 0.6.1   | Apache-2.0 | No    | Postgres embebido para testear migraciones y funciones sin Docker (solo tests) | instalada | No se despliega.              |
| @supabase/supabase-js (Deno, npm:) | 2.120.0 | MIT        | No    | Edge Function eliminar-cuenta                                                  | instalada | Importada con `npm:` en Deno. |
| standardwebhooks (Deno, npm:)      | 1.0.0   | MIT        | No    | Verificar la firma del Send SMS hook                                           | instalada | Importada con `npm:` en Deno. |
