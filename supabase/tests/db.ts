import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIGRACIONES = join(import.meta.dirname, '..', 'migrations');

/**
 * Lo mínimo de Supabase que usan las migraciones: roles, auth.users y auth.uid().
 * En Supabase real esto ya existe; acá se simula para poder testear sin Docker.
 */
const STUB_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (
    id uuid primary key,
    email text,
    phone text,
    phone_confirmed_at timestamptz,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated, service_role;
  create publication supabase_realtime;
`;

/**
 * Reemplazo de prueba de PostGIS. PGlite tiene PostGIS como paquete aparte con licencia
 * GPL, que no se usa (CLAUDE.md, sección 10). Esto implementa solo las funciones que usan
 * las migraciones, con distancia haversine (error < 0,5 % frente a PostGIS a escala de
 * ciudad). En Supabase se usa PostGIS real.
 */
const STUB_POSTGIS = `
  create schema extensions;
  create type extensions.geometry as (x double precision, y double precision);
  create domain extensions.geography as extensions.geometry;
  create function extensions.st_makepoint(double precision, double precision)
    returns extensions.geometry language sql immutable as $$ select row($1, $2)::extensions.geometry $$;
  create function extensions.st_setsrid(extensions.geometry, integer)
    returns extensions.geometry language sql immutable as $$ select $1 $$;
  create function extensions.st_x(extensions.geometry)
    returns double precision language sql immutable as $$ select ($1).x $$;
  create function extensions.st_y(extensions.geometry)
    returns double precision language sql immutable as $$ select ($1).y $$;
  create function extensions.st_distance(a extensions.geography, b extensions.geography)
    returns double precision language sql immutable as $$
      select 2 * 6371008.8 * asin(sqrt(
        power(sin(radians((b).y - (a).y) / 2), 2) +
        cos(radians((a).y)) * cos(radians((b).y)) * power(sin(radians((b).x - (a).x) / 2), 2)
      ))
    $$;
  create function extensions.st_dwithin(a extensions.geography, b extensions.geography, m double precision)
    returns boolean language sql immutable as $$ select extensions.st_distance(a, b) <= m $$;
  grant usage on schema extensions to anon, authenticated;
`;

/** Migraciones que dependen de extensiones o esquemas que PGlite no tiene (pg_cron, pg_net, Vault, Storage). */
const SOLO_SUPABASE = ['_programar_', '_webhook_', '_storage_'];

/** Ajustes de las migraciones que dependen de PostGIS real. */
function adaptarParaPglite(sql: string): string {
  return sql
    .replace(/create extension if not exists postgis[^;]*;/gi, '')
    .replace(/extensions\.geography\(Point,\s*4326\)/gi, 'extensions.geography')
    .replace(/create index [^;]* using gist [^;]*;/gi, '');
}

export type Db = PGlite & {
  /** Ejecuta como la persona usuaria `id` (rol authenticated, con RLS). */
  como<T>(id: string, fn: () => Promise<T>): Promise<T>;
  /** Crea un usuario en auth (y su perfil por trigger). */
  crearUsuario(
    id: string,
    opciones?: { celular?: string; confirmado?: boolean; correo?: string },
  ): Promise<void>;
  /** Crea un usuario con el onboarding completo. */
  crearPersona(id: string): Promise<void>;
};

export async function crearDb(): Promise<Db> {
  const pg = new PGlite();
  await pg.exec(STUB_SUPABASE);
  await pg.exec(STUB_POSTGIS);
  for (const archivo of readdirSync(MIGRACIONES)
    .filter((f) => f.endsWith('.sql') && !SOLO_SUPABASE.some((s) => f.includes(s)))
    .sort()) {
    await pg.exec(adaptarParaPglite(readFileSync(join(MIGRACIONES, archivo), 'utf8')));
  }

  const db = pg as Db;

  db.como = async (id, fn) => {
    await pg.exec(
      `set role authenticated; select set_config('request.jwt.claim.sub', '${id}', false);`,
    );
    try {
      return await fn();
    } finally {
      await pg.exec(`reset role; select set_config('request.jwt.claim.sub', '', false);`);
    }
  };

  db.crearUsuario = async (id, { celular, confirmado, correo } = {}) => {
    await pg.query(
      'insert into auth.users (id, email, phone, phone_confirmed_at) values ($1, $2, $3, $4)',
      [id, correo ?? null, celular ?? null, confirmado ? new Date() : null],
    );
  };

  db.crearPersona = async (id) => {
    await db.crearUsuario(id);
    await db.como(id, () =>
      pg.query(`select public.completar_onboarding('Persona de Prueba', '1990-01-01', 'Ñuñoa')`),
    );
  };

  return db;
}

/** Fecha de hoy en Chile según la base (YYYY-MM-DD). */
export async function hoy(db: PGlite): Promise<string> {
  const r = await db.query<{ hoy: string }>(`select public.hoy_chile()::text as hoy`);
  return r.rows[0]!.hoy;
}

export async function menosDias(db: PGlite, dias: number): Promise<string> {
  const r = await db.query<{ f: string }>(`select (public.hoy_chile() - $1::int)::text as f`, [
    dias,
  ]);
  return r.rows[0]!.f;
}

/** Ejecuta y devuelve el SQLSTATE del error, o null si no falló. */
export async function codigoDeError(p: Promise<unknown>): Promise<string | null> {
  try {
    await p;
    return null;
  } catch (e) {
    return (e as { code?: string }).code ?? 'sin_codigo';
  }
}
