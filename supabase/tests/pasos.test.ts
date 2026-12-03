import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, hoy, menosDias, type Db } from './db';

const A = '11111111-1111-1111-1111-111111111111';

type Dia = { fecha: string; pasos: number; fuente?: string };
type Resultado = { dias_procesados: number; patas_otorgadas: number };

let db: Db;
beforeEach(async () => {
  db = await crearDb();
  await db.crearPersona(A);
});

const sincronizar = async (dias: Dia[]) => {
  const r = await db.como(A, () =>
    db.query<{ r: Resultado }>('select public.sincronizar_pasos($1::jsonb) r', [
      JSON.stringify(dias.map((d) => ({ fuente: 'healthkit', ...d }))),
    ]),
  );
  return r.rows[0]!.r;
};

const saldo = async () =>
  (
    await db.query<{ s: number }>(
      `select coalesce(sum(cantidad), 0)::int s from public.movimientos_patas where perfil_id = '${A}'`,
    )
  ).rows[0]!.s;

const parametro = (clave: string, valor: string) =>
  db.exec(`update public.parametros set valor = '${valor}' where clave = '${clave}'`);

const registradoHace = (dias: number) =>
  db.exec(
    `update public.perfiles set creado_en = now() - interval '${dias} days' where id = '${A}'`,
  );

describe('conversión y tope', () => {
  it.each([
    [0, 0],
    [999, 0],
    [1000, 1],
    [1999, 1],
    [8421, 8],
    [14999, 14],
    [15000, 15],
    [22000, 15],
  ])('%i pasos → %i Patas', async (pasos, patas) => {
    const r = await sincronizar([{ fecha: await hoy(db), pasos }]);
    expect(r.patas_otorgadas).toBe(patas);
    expect(await saldo()).toBe(patas);
  });

  it('usa los valores de parametros, no constantes', async () => {
    await parametro('pasos_por_pata', '500');
    await parametro('tope_diario_patas', '20');
    expect((await sincronizar([{ fecha: await hoy(db), pasos: 12000 }])).patas_otorgadas).toBe(20);
  });
});

describe('idempotencia y sincronizaciones durante el día', () => {
  it('reenviar los mismos pasos no otorga Patas de nuevo', async () => {
    const fecha = await hoy(db);
    await sincronizar([{ fecha, pasos: 5000 }]);
    const r = await sincronizar([{ fecha, pasos: 5000 }]);
    expect(r.patas_otorgadas).toBe(0);
    expect(await saldo()).toBe(5);
  });

  it('otorga solo la diferencia cuando los pasos del día aumentan', async () => {
    const fecha = await hoy(db);
    await sincronizar([{ fecha, pasos: 3200 }]);
    const r = await sincronizar([{ fecha, pasos: 7900 }]);
    expect(r.patas_otorgadas).toBe(4);
    expect(await saldo()).toBe(7);
    const movs = await db.query(
      `select count(*)::int n from public.movimientos_patas where perfil_id = '${A}'`,
    );
    expect(movs.rows[0]).toEqual({ n: 2 });
  });

  it('un total menor (otro teléfono, datos borrados) no resta pasos ni Patas', async () => {
    const fecha = await hoy(db);
    await sincronizar([{ fecha, pasos: 9000 }]);
    await sincronizar([{ fecha, pasos: 2000 }]);
    const r = await db.query(
      `select pasos, patas_otorgadas from public.pasos_diarios where perfil_id = '${A}'`,
    );
    expect(r.rows[0]).toEqual({ pasos: 9000, patas_otorgadas: 9 });
    expect(await saldo()).toBe(9);
  });

  it('nunca supera el tope aunque se sincronice muchas veces', async () => {
    const fecha = await hoy(db);
    for (const pasos of [4000, 9000, 14000, 16000, 25000]) {
      await sincronizar([{ fecha, pasos }]);
    }
    expect(await saldo()).toBe(15);
  });

  it('las Patas ganadas vencen 60 días después del día en que se caminó', async () => {
    const fecha = await hoy(db);
    await sincronizar([{ fecha, pasos: 3000 }]);
    const r = await db.query<{ ok: boolean }>(
      `select vence_el = public.hoy_chile() + 60 ok from public.movimientos_patas where perfil_id = '${A}'`,
    );
    expect(r.rows[0]!.ok).toBe(true);
  });
});

describe('ventana de días', () => {
  it('por defecto no acepta días anteriores al registro', async () => {
    const r = await sincronizar([
      { fecha: await menosDias(db, 2), pasos: 9000 },
      { fecha: await hoy(db), pasos: 1000 },
    ]);
    expect(r).toMatchObject({ dias_procesados: 1, patas_otorgadas: 1 });
  });

  it('con el límite por registro desactivado acepta hasta 7 días atrás', async () => {
    await parametro('limitar_pasos_desde_registro', 'false');
    const r = await sincronizar([
      { fecha: await menosDias(db, 8), pasos: 9000 },
      { fecha: await menosDias(db, 7), pasos: 5000 },
      { fecha: await hoy(db), pasos: 1000 },
    ]);
    expect(r).toMatchObject({ dias_procesados: 2, patas_otorgadas: 6 });
  });

  it('para una cuenta antigua acepta los últimos 7 días', async () => {
    await registradoHace(30);
    const r = await sincronizar([
      { fecha: await menosDias(db, 10), pasos: 9000 },
      { fecha: await menosDias(db, 7), pasos: 2000 },
      { fecha: await menosDias(db, 1), pasos: 3000 },
    ]);
    expect(r).toMatchObject({ dias_procesados: 2, patas_otorgadas: 5 });
  });

  it('ignora fechas futuras', async () => {
    const r = await sincronizar([{ fecha: await menosDias(db, -1), pasos: 9000 }]);
    expect(r.dias_procesados).toBe(0);
  });
});

describe('antifraude', () => {
  it('marca como sospechoso un día con más de 40.000 pasos y no otorga Patas', async () => {
    const r = await sincronizar([{ fecha: await hoy(db), pasos: 41000 }]);
    expect(r.patas_otorgadas).toBe(0);
    const fila = await db.query(
      `select sospechoso from public.pasos_diarios where perfil_id = '${A}'`,
    );
    expect(fila.rows[0]).toEqual({ sospechoso: true });
  });

  it('un día que pasa a sospechoso conserva lo ya otorgado pero no suma más', async () => {
    const fecha = await hoy(db);
    await sincronizar([{ fecha, pasos: 5000 }]);
    await sincronizar([{ fecha, pasos: 45000 }]);
    expect(await saldo()).toBe(5);
  });
});

describe('validaciones', () => {
  it('exige onboarding completo', async () => {
    const B = '22222222-2222-2222-2222-222222222222';
    await db.crearUsuario(B);
    const r = await db.como(B, () =>
      codigoDeError(db.query(`select public.sincronizar_pasos('[]'::jsonb)`)),
    );
    expect(r).toBe('AP005');
  });

  it.each([
    ['pasos negativos', [{ fecha: '2026-12-01', pasos: -5 }]],
    ['fecha inválida', [{ fecha: 'ayer', pasos: 5 }]],
    ['pasos absurdos', [{ fecha: '2026-12-01', pasos: 1_000_000 }]],
  ])('rechaza %s', async (_nombre, dias) => {
    expect(await codigoDeError(sincronizar(dias as Dia[]))).toBe('AP002');
  });
});

describe('resumen_inicio', () => {
  it('devuelve saldo, pasos de hoy, meta y los 7 días de racha', async () => {
    await registradoHace(30);
    await sincronizar([
      { fecha: await menosDias(db, 1), pasos: 6500 },
      { fecha: await hoy(db), pasos: 4200 },
    ]);
    const r = await db.como(A, () =>
      db.query<{ r: Record<string, unknown> }>('select public.resumen_inicio() r'),
    );
    const resumen = r.rows[0]!.r as {
      saldo: number;
      hoy: { pasos: number; patas: number };
      meta_pasos: number;
      racha: { dias: { pasos: number; cumple: boolean }[] };
    };
    expect(resumen.saldo).toBe(10);
    expect(resumen.hoy).toMatchObject({ pasos: 4200, patas: 4 });
    expect(resumen.meta_pasos).toBe(10000);
    expect(resumen.racha.dias).toHaveLength(7);
    expect(resumen.racha.dias.at(-2)).toMatchObject({ pasos: 6500, cumple: true });
    expect(resumen.racha.dias.at(-1)).toMatchObject({ pasos: 4200, cumple: false });
  });
});
