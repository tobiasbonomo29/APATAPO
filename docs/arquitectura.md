# Arquitectura

## Monorepo

pnpm workspaces. `packages/shared` se consume como código fuente TypeScript (sin paso de build); Metro y Next.js lo transpilan.

| Paquete           | Contenido                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `apps/mobile`     | Expo (React Native) + Expo Router. Development builds con EAS.                                      |
| `apps/web`        | Next.js (App Router). Panel de comercios (`/panel`) y backoffice (`/admin`) con acceso por rol.     |
| `packages/shared` | Tipos generados de Supabase, schemas zod, claves de parámetros, utilidades de fecha y textos es-CL. |
| `supabase/`       | Migraciones SQL versionadas, Edge Functions y `seed.sql` con datos ficticios.                       |

pnpm usa `node-linker=hoisted` (configuración recomendada por Expo para monorepos con módulos nativos). App y web comparten la misma versión de React.

Identificadores de la app por entorno (`APP_ENV` en `app.config.ts`): development y staging usan `cl.apatapo.app.dev` (plan B de Apple, ver abajo); production usa `cl.apatapo.app`.

Herramientas fijadas: Node 24, pnpm 10, TypeScript 6.0 (typescript-eslint todavía no soporta TypeScript 7), ESLint 10, Prettier 3, Vitest 5.

## Entornos

| Entorno    | Supabase                                | Plan                           | Web                      | Migraciones                              |
| ---------- | --------------------------------------- | ------------------------------ | ------------------------ | ---------------------------------------- |
| Desarrollo | Local con Supabase CLI + Docker         | —                              | `localhost`              | `supabase db reset` local                |
| Staging    | Proyecto en la organización del cliente | Gratuito                       | Vercel (preview/staging) | Automáticas desde CI al mergear a `main` |
| Producción | Proyecto en la organización del cliente | **Pro, antes del lanzamiento** | Vercel (producción)      | Manuales, con aprobación                 |

- Las entregas de cada hito se validan en staging.
- **Producción debe pasar al plan Pro antes del lanzamiento**: los proyectos gratuitos de Supabase se pausan por inactividad. Staging puede quedar en el plan gratuito; si se pausa, se reactiva desde el panel antes de una revisión del cliente.
- Las migraciones a producción no las aplica el CI automáticamente. Se despliegan con un workflow manual asociado a un GitHub Environment `production` con revisión requerida.
- Las claves (service role, credenciales de SMS, etc.) viven solo en los secretos de Supabase, Vercel, EAS y GitHub. Nunca en el repo.

## Autenticación

Supabase Auth con Apple, Google y celular (OTP por SMS).

### Celular y SMS

- El envío de SMS pasa por el **Send SMS hook** de Supabase (una Edge Function), para poder cambiar de proveedor (Twilio, o WhatsApp vía Telvoice o Infovip) sin tocar la app.
- Quien entra con celular queda con el celular verificado. La verificación del celular antes del primer canje aplica solo a quienes entraron con Apple o Google.
- Rate limiting y protección contra SMS pumping en el hook y en la configuración de Auth.
- **Mientras el cliente no tenga cuenta del proveedor de SMS**, staging usa los números de prueba con OTP fijo de Supabase (igual que desarrollo). El envío real queda implementado y se activa cargando las credenciales como secretos, sin cambios de código.

### Apple: cuenta provisoria (plan B del Hito 1)

Mientras la cuenta de Apple Developer del cliente (como organización) no esté lista:

- Los development builds y la distribución ad hoc de iOS se firman con la cuenta de Apple Developer del desarrollador, con el bundle ID provisorio **`cl.apatapo.app.dev`**.
- El bundle ID definitivo **`cl.apatapo.app`** se registra después en la cuenta del cliente. TestFlight y App Store salen solo desde la cuenta del cliente.
- El identificador de usuario de Sign in with Apple depende del team de Apple. Los usuarios creados con la cuenta provisoria **no sirven en la cuenta del cliente**. Por eso, con la cuenta provisoria se usan **solo usuarios de prueba ficticios, nunca usuarios reales**. Al migrar, la configuración de Sign in with Apple (Service ID, key, team) se recrea en la cuenta del cliente, se actualiza el proveedor Apple en Supabase y se eliminan los usuarios de prueba.
- HealthKit y Sign in with Apple se habilitan como capabilities en ambos bundle IDs.

## Pasos y Patas

- La app lee el conteo de pasos (HealthKit en iOS, Health Connect en Android), agregado por día calendario en America/Santiago, y descarta los pasos ingresados a mano o de fuentes no confiables.
- La app envía los totales diarios a la función de servidor `sincronizar_pasos`. El servidor valida, guarda en `pasos_diarios`, calcula las Patas (conversión y tope diario leídos de `parametros`) y registra movimientos en `movimientos_patas`. La app nunca escribe pasos aprobados ni saldos.
- Ventana de días aceptados: desde `max(fecha de registro, hoy − dias_atras_pasos)`. El límite por fecha de registro se puede desactivar con el parámetro booleano `limitar_pasos_desde_registro`. `dias_atras_pasos` nunca puede superar 30 (límite de Health Connect).
- El saldo es siempre la suma de `movimientos_patas`; no existe un campo de saldo editable.

Alcance por hito: en el Hito 1 se implementan `perfiles`, `parametros`, `pasos_diarios` y `movimientos_patas` con RLS, y la conversión y el tope con tests. FIFO de vencimientos y racha quedan para el Hito 3.
