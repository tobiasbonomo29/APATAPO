import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { crearDb, type Db } from './db';

describe('parametros_publicos (sitio web sin sesión)', () => {
  let db: Db;

  beforeAll(async () => {
    db = await crearDb();
  });

  afterAll(async () => {
    await db.close();
  });

  async function comoAnon() {
    await db.exec('set role anon');
    try {
      const r = await db.query<{ p: Record<string, unknown> }>(
        'select public.parametros_publicos() as p',
      );
      return r.rows[0]!.p;
    } finally {
      await db.exec('reset role');
    }
  }

  it('anon lee las reglas públicas del programa', async () => {
    const p = await comoAnon();
    expect(p.pasos_por_pata).toBe(1000);
    expect(p.tope_diario_patas).toBe(15);
    expect(p).toHaveProperty('frecuencia_canje_dias');
    expect(p).toHaveProperty('vencimiento_dias');
  });

  it('nunca expone los umbrales de antifraude', async () => {
    const p = await comoAnon();
    expect(p).not.toHaveProperty('pasos_dia_sospechoso');
    expect(p).not.toHaveProperty('limitar_pasos_desde_registro');
    expect(p).not.toHaveProperty('canjes_dia_comercio_alerta');
  });

  it('anon sigue sin poder leer la tabla directo', async () => {
    await db.exec('set role anon');
    try {
      await expect(db.query('select * from public.parametros')).rejects.toMatchObject({
        code: '42501',
      });
    } finally {
      await db.exec('reset role');
    }
  });
});
