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
| vitest                 | 5.1.2   | MIT        | No    | Tests (packages/shared)                                     | instalada |                                                                     |
| supabase               | 3.5.0   | MIT        | No    | Supabase CLI: base local, migraciones y generación de tipos | instalada | Descarga el binario del CLI. Requiere Docker para `supabase start`. |

## App móvil (apps/mobile)

| Librería                           | Versión | Licencia | Costo | Uso                                                                     | Estado    | Notas                                                                                                                                                                                                             |
| ---------------------------------- | ------- | -------- | ----- | ----------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| @kingstinct/react-native-healthkit | 16.2.0  | MIT      | No    | Lectura de pasos en iOS (HealthKit)                                     | aprobada  | Trae config plugin de Expo (entitlement y textos de permiso en Info.plist). Expone metadatos de origen (`sourceRevision`, `HKWasUserEntered`) para descartar pasos ingresados a mano. Requiere development build. |
| react-native-nitro-modules         | 0.37.2  | MIT      | No    | Dependencia nativa requerida por @kingstinct/react-native-healthkit v16 | aprobada  | Dependencia par (peer); se instala con la anterior.                                                                                                                                                               |
| react-native-health-connect        | 4.1.3   | MIT      | No    | Lectura de pasos en Android (Health Connect)                            | aprobada  | Expone `metadata.dataOrigin` y `recordingMethod` para filtrar ingresos manuales y fuentes no confiables. Lectura histórica limitada a 30 días antes del primer permiso.                                           |
| expo-health-connect                | 0.1.1   | MIT      | No    | Config plugin de Expo para Health Connect                               | aprobada  | Agrega permisos y la activity de política de privacidad al AndroidManifest. Versión 0.x: fijar versión exacta.                                                                                                    |
| expo-build-properties              | 58.0.12 | MIT      | No    | Fijar minSdkVersion / compileSdkVersion que pide Health Connect         | aprobada  | Paquete oficial de Expo (SDK 58).                                                                                                                                                                                 |
| expo                               | 58.1.0  | MIT      | No    | SDK de Expo                                                             | instalada | Versiones del resto de paquetes `expo-*` alineadas con `expo install`.                                                                                                                                            |
| expo-router                        | 58.0.33 | MIT      | No    | Navegación por archivos                                                 | instalada |                                                                                                                                                                                                                   |
| expo-dev-client                    | 58.0.22 | MIT      | No    | Development builds (necesario para HealthKit y Health Connect)          | instalada |                                                                                                                                                                                                                   |
| expo-constants                     | 58.0.16 | MIT      | No    | Leer la configuración del entorno en runtime                            | instalada |                                                                                                                                                                                                                   |
| expo-linking                       | 58.0.17 | MIT      | No    | Deep links (requerido por expo-router)                                  | instalada |                                                                                                                                                                                                                   |
| expo-status-bar                    | 58.0.5  | MIT      | No    | Barra de estado                                                         | instalada |                                                                                                                                                                                                                   |
| react                              | 19.3.0  | MIT      | No    | UI                                                                      | instalada | Misma versión en app y web (monorepo hoisted).                                                                                                                                                                    |
| react-native                       | 0.88.1  | MIT      | No    | UI nativa                                                               | instalada |                                                                                                                                                                                                                   |
| react-native-safe-area-context     | 5.11.1  | MIT      | No    | Áreas seguras (requerido por expo-router)                               | instalada |                                                                                                                                                                                                                   |
| react-native-screens               | 4.30.1  | MIT      | No    | Pantallas nativas (requerido por expo-router)                           | instalada |                                                                                                                                                                                                                   |
| @types/react                       | 19.3.3  | MIT      | No    | Tipos de React (desarrollo)                                             | instalada |                                                                                                                                                                                                                   |

### Alternativas descartadas

| Librería            | Versión | Licencia | Motivo                                                                                                                   |
| ------------------- | ------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| react-native-health | 1.19.0  | MIT      | Sin publicaciones desde octubre de 2024; API basada en callbacks, sin tipos de primera clase ni config plugin mantenido. |

## Web (apps/web)

| Librería                       | Versión         | Licencia | Costo | Uso                                | Estado    | Notas                       |
| ------------------------------ | --------------- | -------- | ----- | ---------------------------------- | --------- | --------------------------- |
| next                           | 16.4.6          | MIT      | No    | Framework web (panel y backoffice) | instalada |                             |
| react                          | 19.3.0          | MIT      | No    | UI                                 | instalada | Fijada igual que en la app. |
| react-dom                      | 19.3.0          | MIT      | No    | UI                                 | instalada |                             |
| @types/react, @types/react-dom | 19.3.3 / 19.3.0 | MIT      | No    | Tipos (desarrollo)                 | instalada |                             |

## Compartidas (packages/shared) y backend (supabase)

Sin dependencias registradas todavía.
