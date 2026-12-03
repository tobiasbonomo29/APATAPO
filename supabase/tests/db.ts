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
    phone text,
    phone_confirmed_at timestamptz,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  grant usage on schema public to anon, authenticated;
`;

export type Db = PGlite & {
  /** Ejecuta como la persona usuaria `id` (rol authenticated, con RLS). */
  como<T>(id: string, fn: () => Promise<T>): Promise<T>;
  /** Crea un usuario en auth (y su perfil por trigger). */
  crearUsuario(id: string, opciones?: { celular?: string; confirmado?: boolean }): Promise<void>;
  /** Crea un usuario con el onboarding completo. */
  crearPersona(id: string): Promise<void>;
};

export async function crearDb(): Promise<Db> {
  const pg = new PGlite();
  await pg.exec(STUB_SUPABASE);
  for (const archivo of readdirSync(MIGRACIONES)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    await pg.exec(readFileSync(join(MIGRACIONES, archivo), 'utf8'));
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

  db.crearUsuario = async (id, { celular, confirmado } = {}) => {
    await pg.query('insert into auth.users (id, phone, phone_confirmed_at) values ($1, $2, $3)', [
      id,
      celular ?? null,
      confirmado ? new Date() : null,
    ]);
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
