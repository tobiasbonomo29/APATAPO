import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { crearDb } from './db';

it('el seed de desarrollo aplica sobre las migraciones', async () => {
  const db = await crearDb();
  await db.exec(readFileSync(join(import.meta.dirname, '..', 'seed.sql'), 'utf8'));
  const r = await db.query<{ n: number }>(
    `select count(*)::int n from public.comercios where estado = 'aprobado'`,
  );
  expect(r.rows[0]!.n).toBe(3);
});
