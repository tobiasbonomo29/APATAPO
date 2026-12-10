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
