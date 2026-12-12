# Capturas de la app en web (solo para informes)

Esta rama no se mergea a `main`. Agrega `react-native-web` y, solo en web, reemplazos de `react-native-maps` (mapa ilustrado) y `expo-notifications`, y pasos simulados en `src/salud/index.ts`.

1. `cd apps/mobile && npx expo start --web --port 8090`
2. Manejar el navegador con Playwright o patchright:
   - `act.mjs` recibe en la variable `ACTS` una lista JSON de pasos (`click`, `fill`, `goto`, `scroll`, `shot`) y en `D` la carpeta de salida. Usa viewport de iPhone (390x844) y ubicación en Ñuñoa.
   - `web.mjs` captura el sitio público en Vercel.
   - `pdf.mjs` genera el PDF a partir del `informe.html`.
3. Login: número de prueba 9 0000 0001, código 123456.
