# Publicación en App Store y Google Play

Borrador de las fichas y de los formularios de privacidad, fiel a lo que hace la app hoy. Lo revisa el cliente antes del Hito 4. Si cambian los datos que usa la app, hay que actualizar este documento y la política de privacidad (`packages/shared/src/legal.ts`).

## URLs que piden las tiendas

Con el dominio definitivo, reemplazar `apatapo-sitio.vercel.app`.

| Campo                               | URL                                              |
| ----------------------------------- | ------------------------------------------------ |
| Política de privacidad              | https://apatapo-sitio.vercel.app/privacidad      |
| Términos (EULA, opcional en Apple)  | https://apatapo-sitio.vercel.app/terminos        |
| Soporte (Apple: Support URL)        | https://apatapo-sitio.vercel.app/soporte         |
| Eliminación de cuenta (Google Play) | https://apatapo-sitio.vercel.app/eliminar-cuenta |
| Sitio de marketing                  | https://apatapo-sitio.vercel.app                 |

## Ficha

- **Nombre:** APATAPO
- **Subtítulo (App Store, máx. 30):** Camina y canjea en tu barrio
- **Descripción breve (Google Play, máx. 80):** Tus pasos valen premios: suma Patas caminando y canjéalas cerca de ti.
- **Categoría:** Salud y forma física. Secundaria (Apple): Estilo de vida.
- **Palabras clave (App Store, máx. 100):** pasos,caminar,premios,canje,santiago,chile,barrio,cafe,podometro,salud,desafios,puntos
- **Descripción:**

> Camina como siempre y gana premios en tu barrio.
>
> APATAPO cuenta tus pasos desde el teléfono, sin relojes ni aparatos, y los convierte en Patas. Con tus Patas canjeas café, almuerzos, clases y más en locales adheridos de Santiago.
>
> • Cada 1.000 pasos sumas una Pata, con un tope diario.
> • Mira en el mapa los locales cercanos y sus premios.
> • Canjea mostrando un código de 4 dígitos en el local.
> • Mantén tu racha semanal y gana Patas extra.
> • Súmate a desafíos con tu comuna y gana premios colectivos.
>
> Solo leemos la cantidad de pasos: ningún otro dato de salud. Tu ubicación se usa solo con la app abierta, para mostrarte los locales cercanos.
>
> APATAPO es gratis y para mayores de 18 años.

Las cifras (1.000 pasos por Pata, tope diario) son parámetros. Si cambian en el backoffice, hay que actualizar la descripción.

## Clasificación por edad

- Contenido: sin contenido sensible. Apple 4+; en el cuestionario IARC de Google, todo "No".
- **Público objetivo (Google Play):** 18 años o más. El servicio es solo para adultos (la app lo valida en el registro). Esto también evita las exigencias de Familias.

## Google Play: Seguridad de los datos

Cifrado en tránsito: sí. La persona puede pedir que se borren sus datos: sí (en la app y en `/eliminar-cuenta`). No se comparten datos con terceros; los proveedores procesan los datos por cuenta de APATAPO, y eso no cuenta como compartir.

| Tipo de dato                                                           | Recopilado                            | Obligatorio | Propósitos                                                     |
| ---------------------------------------------------------------------- | ------------------------------------- | ----------- | -------------------------------------------------------------- |
| Información personal: nombre                                           | Sí                                    | Sí          | Funcionalidad de la app, gestión de la cuenta                  |
| Información personal: correo electrónico                               | Sí (solo si entra con Apple o Google) | No          | Gestión de la cuenta                                           |
| Información personal: número de teléfono                               | Sí                                    | Sí          | Gestión de la cuenta, prevención de fraude                     |
| Información personal: otra (fecha de nacimiento, comuna)               | Sí                                    | Sí          | Funcionalidad de la app (mayoría de edad, desafíos por comuna) |
| Salud y actividad física: actividad física (pasos)                     | Sí                                    | Sí          | Funcionalidad de la app, prevención de fraude                  |
| Ubicación: ubicación precisa                                           | Sí, **procesada de forma efímera**    | No          | Funcionalidad de la app (locales cercanos)                     |
| Actividad en la app: interacciones                                     | Sí                                    | No          | Estadísticas                                                   |
| Información y rendimiento de la app: registros de fallas y diagnóstico | Sí                                    | No          | Estadísticas, funcionalidad                                    |
| Identificadores de dispositivo u otros                                 | Sí                                    | Sí          | Prevención de fraude, notificaciones                           |

## Google Play: Health Connect

En Play Console > Contenido de la app > Permisos de salud:

- Permiso: `android.permission.health.READ_STEPS` (solo lectura).
- Justificación: "APATAPO convierte los pasos diarios de la persona en puntos (Patas) canjeables en comercios. Lee solo el total de pasos por día; no lee otros datos ni escribe en Health Connect."
- Al tocar el enlace de privacidad en el diálogo de Health Connect, el sistema abre la app (el plugin de `react-native-health-connect` configura el intent). La pantalla de permiso de la app enlaza a la política de privacidad.

## App Store: Privacidad de la app

Datos **vinculados** a la persona (Sentry y PostHog solo reciben el id interno, sin nombre ni celular):

| Categoría               | Datos                                                   | Uso                                  |
| ----------------------- | ------------------------------------------------------- | ------------------------------------ |
| Información de contacto | Nombre, número de teléfono, correo (si entra con Apple) | Funcionalidad de la app              |
| Salud y forma física    | Forma física (pasos)                                    | Funcionalidad de la app              |
| Identificadores         | ID de usuario, ID de dispositivo                        | Funcionalidad de la app (antifraude) |
| Uso                     | Interacción con el producto                             | Análisis                             |
| Diagnóstico             | Datos de fallos, datos de rendimiento                   | Funcionalidad de la app              |

- **Ubicación:** no se declara como recopilada. Se envía al servidor solo para calcular distancias en esa consulta y no se guarda; Apple no la considera recopilación.
- **Rastreo:** no. No se usa IDFA ni se cruzan datos con terceros, así que no hace falta App Tracking Transparency.

## Notas para la revisión

**Cuenta de demostración.** Usar el número de prueba **+56 9 0000 0001** con el código **123456**. Se configura en Supabase Auth de **producción**: Authentication > Sign In / Providers > Phone > Test phone numbers. Sin esto, Apple rechaza la app por falta de acceso.

Texto sugerido para App Review (Apple) y para el acceso a la app (Google):

> APATAPO convierte los pasos diarios en puntos canjeables en comercios de Santiago de Chile.
> Para ingresar: toque "Continuar con tu celular", ingrese 9 0000 0001 y el código 123456.
> La app lee solo el total de pasos diarios de HealthKit (iPhone) o Health Connect (Android), y no lee otros datos de salud. Si el dispositivo de revisión no tiene pasos, la pantalla de Inicio se muestra en cero.
> La ubicación se pide solo con la app abierta, para mostrar locales cercanos en el mapa.
> La cuenta se elimina desde Perfil > Eliminar cuenta.

## Material gráfico

| Pieza             | App Store                                                                | Google Play                                                    |
| ----------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------- |
| Ícono             | `apps/mobile/assets/icon.png` (1024×1024, sin transparencia)             | `docs/tiendas/google-play/play-icono-512.png`                  |
| Capturas          | `docs/tiendas/app-store/` (6, 1290×2796: tamaño válido para iPhone 6,9") | `docs/tiendas/google-play/android-*.png` (6, 1080×1920, 9:16)  |
| Gráfico destacado | —                                                                        | `docs/tiendas/google-play/play-grafico-destacado-1024x500.png` |

Las capturas están listas para subir, en este orden:

1. Inicio ("Tus pasos valen").
2. Ficha de un comercio ("Canjea en tu barrio").
3. Código de canje ("Muestra tu código y listo").
4. Desafío y ranking de comunas ("Camina junto a tu comuna").
5. Historial de Patas ("Cada Pata, a la vista").
6. Perfil ("Tus datos, bajo control").

Salen de la app real en staging con los datos de demostración (`supabase/demo/datos-demo.sql`), enmarcadas con las plantillas de `herramientas/capturas/tienda` (rama `herramientas/capturas`). Los comercios y las personas son ficticios. Si al publicar ya hay comercios piloto reales, conviene rehacerlas con ellos, con su autorización.

## Envío con EAS

- **Android:** subir a EAS la clave JSON de una cuenta de servicio de Google Play (`eas credentials`). Después: `eas build --profile production --platform android` y `eas submit --platform android --profile production`, que va a la pista interna (ver `eas.json`).
- **iOS:** con la cuenta de Apple Developer de APATAPO, `eas build --profile production --platform ios` crea el App ID `cl.apatapo.app` con HealthKit y Sign in with Apple. Después, `eas submit --platform ios` sube a TestFlight. Pide el `ascAppId` la primera vez; después se agrega a `eas.json`.
- El número de versión de la tienda lo lleva EAS (`appVersionSource: remote`, `autoIncrement` en production).
