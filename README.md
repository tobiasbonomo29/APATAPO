# APATAPO

App que convierte pasos en Patas canjeables en comercios adheridos de Santiago de Chile.

## Requisitos

- Node 24 (ver `.nvmrc`)
- pnpm 10 (`corepack enable`)
- Docker y Supabase CLI para el entorno de desarrollo local
- **No clonar dentro de OneDrive (ni Dropbox o iCloud)**: la sincronización marca los archivos de `node_modules` como archivos de nube y Metro (la app móvil) no puede leerlos. Si ya pasó, mover el repo y borrar la caché de pnpm (`pnpm store path`) antes de reinstalar.

## Comandos

```sh
pnpm install
pnpm check        # formato, lint, tipos y tests de todo el monorepo
```

## Estructura

```
apps/mobile      App Expo (iOS y Android)
apps/web         Next.js: /panel (comercios) y /admin (backoffice)
packages/shared  Tipos, constantes, utilidades y textos es-CL
supabase/        Migraciones, Edge Functions y seed de datos ficticios
docs/            Arquitectura, dependencias y notas de entrega por hito
```

Más detalle en [docs/arquitectura.md](docs/arquitectura.md).

## Continuar en otra PC

1. Instalar Node 24 y activar pnpm 10 (`corepack enable`). Clonar **fuera de OneDrive** y correr `pnpm install`.
2. Crear los archivos de entorno a partir de los `.env.example` (no están en git):
   - `apps/mobile/.env` y `apps/web/.env.local`, con la URL de staging (`https://wrifjkgwhrvjtqczpdfq.supabase.co`) y la publishable key. Las dos están en Supabase > Project Settings > API Keys y son públicas.
3. Iniciar sesión en las herramientas: `npx supabase login`, `eas login` (organización `apatapos-team`) y `vercel login`. Después, `vercel link` dentro de `apps/web` (proyecto `apatapo-sitio`).
4. Ver la app en un teléfono con Expo Go, que usa pasos simulados y solo login por celular: `cd apps/mobile && npx expo start --go --lan`. El teléfono tiene que estar en la misma red Wi-Fi. Número de prueba: 9 0000 0001, código 123456.

Cronograma y estado de cada entrega: [docs/cronograma.md](docs/cronograma.md) y [docs/entregas/](docs/entregas/).

Cuentas y credenciales que faltan para producción: [docs/puesta-en-marcha.md](docs/puesta-en-marcha.md).

Datos de demostración de staging (comercios, premios, desafío y el historial de la usuaria de prueba): [supabase/demo/datos-demo.sql](supabase/demo/datos-demo.sql). Se puede volver a correr sin duplicar nada. Nunca en producción.
