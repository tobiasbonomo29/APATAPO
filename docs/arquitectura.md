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

### Despliegue del backend (GitHub Actions)

- `ci.yml`, job `staging`: en cada push a `main`, después de formato, lint, tipos y tests, corre `supabase db push` y `supabase functions deploy` contra staging. También se puede correr a mano (Actions > CI > Run workflow, rama `main`). Su primer paso revisa la configuración del environment `staging`: si falta la variable o algún secreto, el despliegue se saltea con un aviso en el resumen del run. La revisión va en un paso porque el `if` de un job no ve las variables de su environment.
- `produccion.yml`: solo manual (`workflow_dispatch`), con el tag o commit a desplegar. Corre los tests, lista las migraciones pendientes y las aplica después de la aprobación del environment `production`.
- Configuración en GitHub (Settings > Environments), una por environment (`staging` y `production`):
  - Variable `SUPABASE_PROJECT_REF`.
  - Secretos `SUPABASE_ACCESS_TOKEN` (token personal de una cuenta de la organización del cliente) y `SUPABASE_DB_PASSWORD`.
  - En `production`: "Required reviewers" activado y restringido a la rama `main` y tags `hito-*`.
- Los secretos de las Edge Functions (Twilio, Expo push, etc.) se cargan una vez por proyecto con `supabase secrets set`; no pasan por el CI.

### Staging: estado actual

- Supabase: proyecto `APATAPO` (`wrifjkgwhrvjtqczpdfq`, us-west-2, plan gratuito). Migraciones y las 4 Edge Functions desplegadas.
- Web: proyecto de Vercel `apatapo-sitio` (https://apatapo-sitio.vercel.app), Root Directory `apps/web`, Node 24.
- Auth (aplicado por la Management API, no por `config push`, porque `config.jsonc` tiene URLs locales):
  - `site_url` del sitio de Vercel; redirecciones permitidas: el sitio, `http://localhost:3000/**` y `apatapo://**`.
  - Código por correo de 6 dígitos, 10 minutos, sin confirmación de correo (igual que en local).
  - Celular habilitado solo con los números de prueba con OTP fijo, vigentes hasta el 30-06-2027.
- Push: secreto `PUSH_WEBHOOK_SECRET` en la función y `url_enviar_push` / `secreto_enviar_push` en Vault.
- Pendiente: SMTP propio (en el plan gratuito, Supabase no permite cambiar la plantilla `codigo-acceso.html` con su correo incluido, y la plantilla por defecto manda un enlace en vez del código), Google Geocoding, proveedor de SMS, Apple y Google Sign-In, y Expo/EAS.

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

### Lectura de pasos por plataforma

- **iOS (HealthKit):** estadísticas diarias (`cumulativeSum`) ancladas a la medianoche de Chile, excluyendo muestras con `HKWasUserEntered`. HealthKit ya deduplica iPhone y Apple Watch. HealthKit no informa si la persona negó la lectura: si todos los días vienen en 0, Inicio muestra cómo revisarlo en Salud.
- **Android (Health Connect):** se leen los registros `Steps` (la agregación de Health Connect no permite filtrar por método de registro), se descartan los de `RECORDING_METHOD_MANUAL_ENTRY` y, por día, se toma la app de origen con más pasos en lugar de sumar apps (evita contar dos veces la misma caminata). Lógica en `packages/shared/src/pasos/agrupar.ts`, con tests.
- La app sincroniza al abrir Inicio, al volver a primer plano y con pull-to-refresh. Envía totales por día; el servidor guarda el mayor total visto por día y otorga solo la diferencia de Patas (idempotente y serializado por fila).
- Un día con más pasos que `pasos_dia_sospechoso` queda marcado y no otorga Patas nuevas hasta revisión del admin (Hito 3).

### Notificaciones

- Los avisos se crean en la base (`public.notificaciones`) por triggers o tareas programadas: canje validado, premio de desafío y Patas por vencer (semanal, 13:00 UTC). Se guarda el tipo y los datos; el texto vive en `packages/shared` y lo usan la app y la Edge Function.
- Push: un trigger con pg_net llama a la Edge Function `enviar-push`, que envía por el servicio de Expo a los tokens de la persona y borra los dados de baja. La URL y el secreto se cargan por entorno en Supabase Vault (`url_enviar_push`, `secreto_enviar_push`) y en el secreto `PUSH_WEBHOOK_SECRET` de la función. Sin eso, los avisos quedan solo dentro de la app.
- La app pide el permiso desde la pantalla de Notificaciones, con una explicación previa; nunca al abrir por primera vez. El token se registra con `registrar_token_push` y se borra al cerrar sesión.
- Requiere el proyecto de EAS (`extra.eas.projectId` en `app.config.ts`, organización `apatapos-team`) y, en iOS, la clave APNs cargada en EAS; en Android, las credenciales FCM en EAS.
- `enviar-push` importa los textos desde `packages/shared` con ruta relativa. Si el despliegue de Supabase no incluye archivos fuera de `supabase/functions`, el plan B es copiar el archivo en el paso de CI antes de desplegar.

### Sitio público (apps/web, / y /comercios)

- Landing para personas (`/`) y página para comercios (`/comercios`), en el grupo de rutas `app/(sitio)` con su propia cabecera y pie. La copia vive en `textos.web.sitio`.
- Las cifras de las reglas (pasos por Pata, tope diario, racha, vigencia, frecuencia de canje, duración del código) se leen sin sesión con la función `parametros_publicos()`, que devuelve solo los parámetros con `publico = true`. La tabla `parametros` sigue cerrada para `anon`. Las páginas se regeneran cada hora (`revalidate = 3600`); si la base no responde, se muestran sin cifras.
- Las insignias de App Store y Google Play se muestran como "muy pronto", sin enlace, hasta que la app esté publicada.

### Sistema de diseño

- Tokens en `packages/shared/src/tema/tokens.ts`: lima `#C6F432`, azul noche `#0F1B2D` y fondo crema `#FAF7F0`, tomados de la demo de marca. Tipografías: Plus Jakarta Sans (títulos) e Inter (cuerpo). En la web, `next/font` las sirve desde el propio sitio.
- El lima es solo relleno, con texto noche encima. Texto, links e íconos de acción sobre fondo claro usan `acento` (`#2E6B00`). Los pares de contraste se testean a 4.5:1.
- La web expone todos los tokens como variables CSS (`--color-*`, `--espacio-*`, `--radio-*`) desde `app/layout.tsx`.

### Panel de comercios (apps/web, /panel)

- Acceso con un código de 6 dígitos por correo (Supabase Auth, plantilla `supabase/templates/codigo-acceso.html`). Solo el flujo de registro de comercio crea cuentas nuevas; los cajeros los agrega el dueño.
- Registro: la web normaliza el RUT, geocodifica la dirección en el servidor (`GOOGLE_GEOCODING_API_KEY`, solo servidor) y llama a `registrar_comercio`. El comercio queda `pendiente` hasta que un admin lo aprueba.
- Dueño: premios (`guardar_premio`), horario (`actualizar_horario_comercio`), equipo y métricas. Cajero: solo validar códigos (`validar_canje`), con la respuesta en la misma pantalla.
- Invitar cajero: Edge Function `invitar-cajero` (service role) verifica con la sesión de quien llama que es dueño, crea el usuario de Auth si no existe y lo agrega como cajero (máximo 10 por comercio).
- Los premios ya no se escriben directo en la tabla: todo pasa por funciones que verifican el rol.
- Foto del local: el dueño la sube en "Mi local". Va al bucket público `comercios` de Storage, en la carpeta con el id del comercio (las políticas del bucket solo dejan subir y borrar al dueño, con `comercio_de_ruta`). Después, `actualizar_foto_comercio` guarda la ruta (no la URL) en `comercios.fotos` y devuelve la anterior para borrarla. La app y la web arman la URL con `urlFotoComercio` y la URL de Supabase del entorno. Límite de 5 MB, JPG, PNG o WebP; la server action acepta hasta 6 MB (`next.config.ts`). El bucket se crea en la migración `_storage_`, que los tests con PGlite saltean.
- Producción: configurar SMTP propio en Supabase (el SMTP incluido tiene límites muy bajos y es solo para pruebas).

### Backoffice (apps/web, /admin)

- Acceso: login con correo y contraseña de Supabase Auth (`/ingresar?modo=clave`). El proxy de Next (`proxy.ts`) refresca la sesión y manda a `/ingresar` a quien no la tiene; el layout de `/admin` muestra "sin acceso" si la cuenta no es admin.
- La autorización real está en la base: cada función `admin_*` llama a `exigir_admin()` (error AP018 si no corresponde) y registra la acción en `auditoria_admin`. La web no usa la service role.
- Alta de una persona administradora (una vez por entorno, desde el SQL editor de Supabase):
  1. Crear el usuario en Authentication > Users (correo y contraseña).
  2. `insert into public.administradores (user_id, correo) select id, email from auth.users where email = '<correo>';`
- Funciones: resumen, comercios (aprobar, pausar, rechazar, clasificar), desafíos (crear en borrador, activar uno a la vez, cerrar con cálculo de ganadores), alertas de fraude (revisar, bloquear cuenta, pausar comercio), personas (bloquear, poner en revisión, ajustar Patas con motivo), canjes y parámetros (validados por tipo; `dias_atras_pasos` ≤ 30).
- Nota: el trigger de `auth.users` crea un perfil para todo usuario de Auth, también para admins y comercios. Esos perfiles quedan sin onboarding y no aparecen en las búsquedas de personas.

### Errores de negocio

Las funciones de Postgres levantan SQLSTATE propios (`AP001` menor de edad, `AP002` datos inválidos, `AP003` cuenta bloqueada, `AP004` no autenticado, `AP005` onboarding incompleto). La app traduce el código con `mensajeDeError` de `packages/shared`; nunca muestra el mensaje crudo.

### Tests de base de datos

`supabase/tests` aplica todas las migraciones sobre PGlite (Postgres embebido) con un stub mínimo de `auth`, así los tests de reglas de negocio y RLS corren en local y en CI sin Docker. Las validaciones contra Supabase real (Auth, PostgREST) se hacen en staging.

### pnpm

`auto-install-peers=false`: evita que pnpm instale peers opcionales (por ejemplo `react-dom` dentro de la app) con versiones distintas de React.
