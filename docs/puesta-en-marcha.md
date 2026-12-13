# Puesta en marcha: cuentas y credenciales

El código está completo. Lo que falta son cuentas a nombre del cliente y las claves que
salen de ellas. Esta guía dice, para cada una, qué crear, qué valor se obtiene y dónde
se carga. Ningún valor secreto se escribe en el repositorio.

## 1. Cuentas que crea el cliente

| #   | Cuenta                                                          | Para qué                                                       | Costo                          | Plazo                                |
| --- | --------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------ | ------------------------------------ |
| 1   | Apple Developer (como organización)                             | TestFlight, App Store, Sign in with Apple, push en iOS         | USD 99/año                     | Requiere D-U-N-S: 1–2 semanas        |
| 2   | Google Play Console                                             | Prueba interna y publicación en Android                        | USD 25 único                   | 1–3 días (verificación de identidad) |
| 3   | Google Cloud (proyecto "APATAPO")                               | Login con Google, Maps Android, geocodificación de direcciones | Crédito mensual gratis de Maps | Mismo día                            |
| 4   | Firebase (mismo proyecto de Google Cloud)                       | Notificaciones push en Android (FCM)                           | Gratis                         | Mismo día                            |
| 5   | Twilio (o proveedor de WhatsApp)                                | Código por SMS para el login con celular                       | Por mensaje                    | Registro de remitente en Chile: días |
| 6   | Dominio (p. ej. apatapo.cl) y correo                            | Sitio, correos de soporte y privacidad, envío de correos       | ~USD 20/año + correo           | Mismo día                            |
| 7   | Proveedor de correo transaccional (Resend, Postmark o SendGrid) | Códigos de acceso del panel y avisos                           | Gratis en volumen bajo         | Verificar dominio: horas             |
| 8   | Supabase de producción (plan Pro)                               | Base de datos de producción, separada de staging               | USD 25/mes                     | Mismo día                            |
| 9   | Sentry y PostHog                                                | Errores y analítica                                            | Planes gratis                  | Mismo día                            |
| 10  | GitHub (repositorio)                                            | Migraciones automáticas a staging y producción                 | Gratis                         | Mismo día                            |

Además, el cliente debe entregar:

- **Razón social, RUT y ciudad** de la empresa, que van en `packages/shared/src/legal.ts`.
- **Correos reales** de soporte y privacidad, que también van en `legal.ts`.
- **Revisión legal** de la Política de privacidad y los Términos. Son borradores fieles al
  sistema.
- **Correo del administrador** del backoffice.
- **Un iPhone y un Android de prueba.** El Android es necesario para probar Health Connect.

## 2. Dónde va cada valor

### App móvil: variables de EAS (`eas env:create`), por entorno

| Variable                                                                                        | Sale de                                                                                                                                |
| ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                              | Supabase › Project Settings › API                                                                                                      |
| `EXPO_PUBLIC_SITIO_URL`                                                                         | Dominio definitivo del sitio                                                                                                           |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, `GOOGLE_IOS_URL_SCHEME` | Google Cloud › Credenciales › IDs de cliente OAuth (Web, iOS y Android). El de Android lleva la huella SHA-1 que da `eas credentials`. |
| `GOOGLE_MAPS_ANDROID_API_KEY` (y `GOOGLE_MAPS_IOS_API_KEY`, opcional)                           | Google Cloud › Credenciales, restringida a la app                                                                                      |
| `EXPO_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT` (y `SENTRY_AUTH_TOKEN` como secreto)   | Sentry                                                                                                                                 |
| `EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_HOST`                                           | PostHog                                                                                                                                |

Push: el archivo de servicio de FCM se sube con `eas credentials` (Android). La clave
APNs la genera EAS con la cuenta de Apple.

### Sitio y panel (Vercel › Settings › Environment Variables)

| Variable                                                           | Sale de                                                                                                                 |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase                                                                                                                |
| `GOOGLE_GEOCODING_API_KEY`                                         | Google Cloud (Geocoding API), solo servidor. Sin ella, el registro de comercios avisa que no puede ubicar la dirección. |

### Supabase de producción

1. **Migraciones:** `supabase db push`, o el workflow `produccion.yml`.
2. **Authentication › Providers:**
   - Apple: Services ID, Team ID, Key ID y clave `.p8`.
   - Google: Client ID web y secreto.
   - Phone: habilitado.
3. **Authentication › Hooks › Send SMS:** apuntar a la función `enviar-sms` y copiar el
   secreto generado.
4. **Authentication › SMTP:** datos del proveedor de correo. Copiar la plantilla de
   `supabase/templates/`.
5. **Número de prueba para la revisión de tiendas:** +56 9 0000 0001 con código 123456
   (ver `docs/tiendas.md`).
6. **Secretos de funciones** (`supabase secrets set`):
   - `SEND_SMS_HOOK_SECRETS` y `SMS_PROVEEDOR`.
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` y `TWILIO_MESSAGING_SERVICE_SID`.
   - `PUSH_WEBHOOK_SECRET` (`openssl rand -hex 32`), guardado también en Vault como
     `secreto_enviar_push`.
   - `EXPO_ACCESS_TOKEN` (opcional).
7. **Administrador:** crear el usuario con correo y contraseña, y darle el rol con el SQL de `docs/arquitectura.md` (sección Backoffice).

### GitHub (Settings › Secrets and variables › Actions)

- Variable `SUPABASE_PROJECT_REF`.
- Secretos `SUPABASE_ACCESS_TOKEN` y `SUPABASE_DB_PASSWORD`.
- Usar un entorno para staging y otro para producción.

## 3. Orden recomendado

1. **Esta semana:**
   - Apple Developer: empezar ya, porque el D-U-N-S es lo que más demora.
   - Play Console.
   - Google Cloud y Firebase.
   - Dominio y correo.
2. **Con Google Cloud listo:**
   - Login con Google.
   - Mapa en Android.
   - Geocodificación del panel.
3. **Con Twilio:** login por celular con SMS reales.
4. **Con Apple y Play:**
   - `eas build --profile preview`, para TestFlight y la prueba interna (Hito 4).
   - Fichas de tienda, desde `docs/tiendas.md` (Hito 5).
