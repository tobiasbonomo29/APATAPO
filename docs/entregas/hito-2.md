# Hito 2 · Núcleo (15 de diciembre de 2026 al 11 de enero de 2027)

Alcance pactado: Inicio, Mapa, Ficha, Canjes, modelo de datos y panel de comercios. USD 1.250.

Informe para el cliente: [hito-2/APATAPO-Informe-Hito-2.pdf](hito-2/APATAPO-Informe-Hito-2.pdf). La fuente está en `hito-2/informe.html` y usa las capturas de `docs/tiendas/` y `hito-1/capturas/`. Para regenerar el PDF, abrir el HTML en Chromium e imprimir en A4 con fondos.

## Estado al 18-12-2026

| Entregable            | Estado                                                                                                                                             |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modelo de datos       | Completo: comercios (PostGIS), premios, usuarios de comercio y canjes, con RLS y tests (`comercios_y_canjes`, `panel_comercios`, `foto_comercio`). |
| Inicio                | Completo: pasos del día, Patas, racha, premios que ya te alcanzan y locales cercanos.                                                              |
| Mapa                  | Completo: locales por distancia con filtros y búsqueda; sin ubicación, lista por comuna.                                                           |
| Ficha del comercio    | Completo: foto, premios con precio, cupo del día, motivo si no se puede canjear, frecuencia y horario.                                             |
| Canjes                | Completo: código de 4 dígitos con vencimiento, cancelación, aviso al validar (Realtime) e historial.                                               |
| Panel de comercios    | Completo: registro, premios, horario, foto del local, cajeros, validación de códigos y métricas.                                                   |
| Despliegue en staging | Completo (19-12-2026): migraciones de la foto y bucket `comercios` aplicados; las 4 Edge Functions desplegadas desde el CI.                        |
| Validación en staging | Pendiente: recorrer la lista de abajo en staging y en un teléfono.                                                                                 |

## Cambios del 18-12-2026

- **Foto del local.** La ficha ya mostraba una foto, pero los comercios no tenían cómo subirla. Ahora el dueño la sube en "Mi local" (bucket `comercios` de Storage, solo el dueño puede escribir en la carpeta de su comercio). Migraciones `20261218120000_foto_comercio` y `20261218120100_storage_fotos_comercios`; error nuevo `AP020 foto_invalida`.
- **Volver al código activo.** Si la persona salía de la pantalla del código sin cancelarlo y pedía otro premio, la app decía "Ya tienes un código activo" sin forma de llegar a él. Ahora ofrece "Ver mi código".
- **Mapa sin señal de ubicación.** Con permiso dado pero sin posición (ubicación apagada en el teléfono), el Mapa quedaba cargando para siempre. Ahora muestra los locales de la comuna. Si el permiso se negó antes, "Activar ubicación" abre los Ajustes, y al volver se revisa de nuevo.

## Despliegue del 19-12-2026

- El job de staging del CI nunca había corrido: el `if` del job no ve las variables del environment. Ahora la revisión va en el primer paso, el environment `staging` tiene la variable y los dos secretos, y el job se puede correr a mano.
- La CLI de Supabase 3 apunta a la base local por defecto: `db push` y `migration list` llevan `--remote` (también en `produccion.yml`).
- `enviar-push` no se podía desplegar desde el commit 89bf505, porque `es-CL.ts` importaba `../legal` sin extensión. Ahora importa `../legal.ts`.

## Validación en el emulador de Android (19-12-2026)

Capturas en [hito-2/validacion/](hito-2/validacion/). App de desarrollo contra staging, usuaria de prueba 9 0000 0001.

| Paso         | Resultado                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Inicio    | Correcto: saldo, racha, premios que alcanzan, desafío activo.                                                                                                                                                                          |
| 2. Mapa      | Correcto. Sin señal: lista de la comuna (tras corregir la espera infinita). Con ubicación: validado en el simulador de iPhone (Apple Maps, pines con el precio desde, 21-12-2026); el GPS del emulador de Android no entrega posición. |
| 3. Ficha     | Correcto: estado, frecuencia, saldo, premios con cupo, horario con el día de hoy destacado. Sin foto hasta el paso 5.                                                                                                                  |
| 4. Canje     | Correcto: código de 4 dígitos con vencimiento; "Ver mi código" vuelve al mismo código.                                                                                                                                                 |
| 5 a 7. Panel | Pendiente: staging no tiene cuentas del panel para los comercios de la demo.                                                                                                                                                           |

Errores encontrados y corregidos:

- **Mapa en Android sin clave de Google Maps:** la app se cerraba ("API key not found"). Sin clave, ahora muestra la lista de locales.
- **Ubicación sin respuesta:** si el sistema nunca entregaba la posición, el Mapa quedaba cargando para siempre. Ahora espera 10 segundos y muestra los locales de la comuna.

Video para el cliente: [`hito-2/APATAPO-recorrido-iOS.mp4`](hito-2/APATAPO-recorrido-iOS.mp4) (1 min 6 s, simulador de iPhone, 21-12-2026). Recorre Inicio, Mapa con ubicación, ficha de Heladería Nube, canje con código y su cancelación, Desafíos y Perfil. Los pasos son de demostración: el simulador no tiene sensor de movimiento y la app descarta los pasos ingresados a mano en Salud.

## Lista de validación en staging

Con la usuaria de prueba (9 0000 0001, código 123456) y los datos de `supabase/demo/datos-demo.sql`:

1. Inicio muestra saldo, racha, premios que alcanzan y locales cercanos.
2. Mapa con ubicación: locales ordenados por distancia, filtros y búsqueda. Sin ubicación: locales de la comuna.
3. Ficha: foto, premios, cupo, horario con el día de hoy destacado; un premio que no alcanza dice por qué.
4. Canje: generar el código, salir con "atrás", pedir otro premio, tocar "Ver mi código" y volver al mismo código.
5. Panel (dueño): subir una foto en "Mi local" y verla en la ficha de la app; cambiarla y quitarla.
6. Panel (cajero): validar el código; la app pasa a "¡Canje exitoso!" y el saldo baja.
7. Código vencido o mal escrito: el panel dice que no es válido y no se descuenta nada.

## Pendiente para cerrar

Depende del cliente (ver [puesta-en-marcha.md](../puesta-en-marcha.md)):

1. Datos de los comercios piloto reales y sus premios, para cargarlos en staging.
2. Servicio de correo y dominio, para enviar el código de acceso del panel con la marca.
3. Correo de la persona administradora, para crear su acceso al backoffice.
4. Ingreso con Apple y Google, que siguen pendientes del Hito 1 (cuentas de Apple Developer y Google Cloud).
5. Clave de Google Maps para Android y de Geocoding para ubicar las direcciones al registrar un comercio.

Al aprobarse, marcar el hito con el tag `hito-2`.
