# Hito 1 · Base (1 al 14 de diciembre de 2026)

Alcance pactado: entornos, login con Apple, Google y celular, y sincronización de pasos. USD 500.

Informe para el cliente: [hito-1/APATAPO-Informe-Hito-1.pdf](hito-1/APATAPO-Informe-Hito-1.pdf). La fuente está en `hito-1/informe.html` y las capturas en `hito-1/capturas/`. Para regenerar el PDF, abrir el HTML en Chromium e imprimir en A4 con fondos.

## Estado al 12-12-2026

| Entregable              | Estado                                                                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Entornos                | Completo: desarrollo local, staging en Supabase (`wrifjkgwhrvjtqczpdfq`), web en Vercel (`apatapo-sitio`), EAS (`apatapos-team`) y CI. |
| Login con celular       | Completo en staging, con números de prueba (56900000001 a 56900000003, código 123456, vigentes hasta el 30-06-2027).                   |
| Login con Apple         | Programado. Falta la cuenta de Apple Developer.                                                                                        |
| Login con Google        | Programado. Faltan los clientes OAuth de Google Cloud.                                                                                 |
| Sincronización de pasos | Servidor verificado en staging. Falta probar en un teléfono físico.                                                                    |

## Datos ficticios cargados en staging (12-12-2026)

Se cargaron para las capturas. Se pueden borrar por id.

- Contenido de `supabase/seed.sql`: comercios `a0000000-…-0001` a `…-0004` y sus 5 premios.
- Desafío `d0000000-0000-0000-0000-000000000001`, "Diciembre en movimiento" (activo).
- Usuario de prueba "Camila", +56900000001, con 11 Patas.

## Capturas de la app en web

La app no tiene soporte web. Las capturas se tomaron con la rama `herramientas/capturas`, que agrega `react-native-web` y reemplazos solo para web de `react-native-maps` y `expo-notifications`, más un proveedor de pasos simulado. Esa rama no se mergea a `main`. Los scripts para manejar el navegador están en `herramientas/capturas/` de esa rama.

## Pendiente para cerrar

1. Cuenta de Apple Developer (organización): login con Apple y build de iOS.
2. Proyecto de Google Cloud: clientes OAuth (web, iOS, Android con la huella del keystore de EAS) y proveedor Google en Supabase.
3. Probar con un teléfono físico: APK de desarrollo (`eas build --profile development --platform android`) o Expo Go, que usa pasos simulados.
4. Marcar el hito con el tag `hito-1` cuando el cliente lo apruebe.
