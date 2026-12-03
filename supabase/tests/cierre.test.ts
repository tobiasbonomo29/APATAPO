import { beforeEach, describe, expect, it } from 'vitest';
import { crearDb, hoy, menosDias, type Db } from './db';

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';

let db: Db;
let HOY: string;

beforeEach(async () => {
  db = await crearDb();
  await db.crearPersona(A);
  HOY = await hoy(db);
});

const fecha = (dias: number) => menosDias(db, -dias);

const ganar = async (cantidad: number, venceEnDias: number | null, tipo = 'ganada') =>
  db.query(
    `insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, vence_el, motivo, creado_en)
     values ($1, $2::public.tipo_movimiento, $3, 'pasos', $4::date, 'x', now() - interval '1 minute' * $5)`,
    [
      A,
      tipo,
      cantidad,
      venceEnDias == null ? null : await fecha(venceEnDias),
      1000 - (venceEnDias ?? 999),
    ],
  );

const debitar = (cantidad: number, tipo = 'gastada') =>
  db.query(
    `insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, motivo) values ($1, $2::public.tipo_movimiento, $3, 'canje', 'x')`,
    [A, tipo, -cantidad],
  );

const cierre = async (dia = HOY) =>
  (
    await db.query<{ r: { patas_vencidas: number; bonos_racha: number; alertas: number } }>(
      `select public.cierre_diario($1::date) r`,
      [dia],
    )
  ).rows[0]!.r;

const saldo = async () =>
  (await db.query<{ s: number }>(`select public.saldo_de($1) s`, [A])).rows[0]!.s;

describe('vencimiento FIFO', () => {
  it('vence lo no gastado de los lotes cuyo plazo llegó', async () => {
    await ganar(10, 0); // vence hoy
    await ganar(5, 30);
    await debitar(4);
    expect((await cierre()).patas_vencidas).toBe(6);
    expect(await saldo()).toBe(5);
  });

  it('es idempotente: un segundo cierre no vence de nuevo', async () => {
    await ganar(10, 0);
    await cierre();
    expect((await cierre()).patas_vencidas).toBe(0);
    expect(await saldo()).toBe(0);
  });

  it('los gastos consumen primero las Patas que vencen antes', async () => {
    await ganar(10, 5);
    await ganar(10, 30);
    await debitar(12);
    const lotes = await db.query<{ restante: number }>(
      `select restante from public.lotes_patas($1) order by vence_el`,
      [A],
    );
    expect(lotes.rows.map((l) => l.restante)).toEqual([0, 8]);
  });

  it('no vence lo que todavía tiene plazo', async () => {
    await ganar(10, 1);
    expect((await cierre()).patas_vencidas).toBe(0);
    expect(await saldo()).toBe(10);
  });

  it('los ajustes positivos sin vencimiento se consumen al final y no vencen', async () => {
    await db.query(
      `insert into public.movimientos_patas (perfil_id, tipo, cantidad, motivo) values ($1, 'ajuste', 20, 'Compensación')`,
      [A],
    );
    await ganar(10, 0);
    await debitar(5);
    // Los 5 gastados salen del lote que vence hoy: vencen 5, quedan los 20 del ajuste.
    expect((await cierre()).patas_vencidas).toBe(5);
    expect(await saldo()).toBe(20);
  });

  it('las vencidas anteriores cuentan como débitos', async () => {
    await ganar(10, 0);
    await ganar(10, 1);
    await cierre(HOY);
    expect((await cierre(await fecha(1))).patas_vencidas).toBe(10);
    expect(await saldo()).toBe(0);
  });
});

describe('bono de racha', () => {
  const pasos = async (diasAtras: number, n: number, sospechoso = false) =>
    db.query(
      `insert into public.pasos_diarios (perfil_id, fecha, pasos, fuente, sospechoso) values ($1, $2::date, $3, 'x', $4)`,
      [A, await menosDias(db, diasAtras), n, sospechoso],
    );

  const bonos = async () =>
    (
      await db.query<{ n: number }>(
        `select count(*)::int n from public.movimientos_patas where tipo = 'bono_racha'`,
      )
    ).rows[0]!.n;

  it('7 días seguidos con 6.000 pasos o más dan un bono de 5 Patas', async () => {
    for (let d = 7; d >= 1; d--) await pasos(d, 6000);
    expect((await cierre()).bonos_racha).toBe(1);
    expect(await saldo()).toBe(5);
  });

  it('es idempotente', async () => {
    for (let d = 7; d >= 1; d--) await pasos(d, 6500);
    await cierre();
    expect((await cierre()).bonos_racha).toBe(0);
    expect(await bonos()).toBe(1);
  });

  it('6 días no alcanzan y un día bajo el mínimo corta la racha', async () => {
    for (let d = 6; d >= 1; d--) await pasos(d, 9000);
    await pasos(7, 5999);
    expect((await cierre()).bonos_racha).toBe(0);
  });

  it('14 días seguidos dan dos bonos, no uno por día desde el séptimo', async () => {
    for (let d = 14; d >= 1; d--) await pasos(d, 7000);
    expect((await cierre()).bonos_racha).toBe(2);
  });

  it('el día de hoy no cuenta hasta que se cierra', async () => {
    for (let d = 6; d >= 0; d--) await pasos(d, 7000);
    expect((await cierre()).bonos_racha).toBe(0);
  });

  it('un día sospechoso no cuenta para la racha', async () => {
    for (let d = 7; d >= 1; d--) await pasos(d, 7000, d === 4);
    expect((await cierre()).bonos_racha).toBe(0);
  });

  it('el bono vence como cualquier Pata ganada', async () => {
    for (let d = 7; d >= 1; d--) await pasos(d, 7000);
    await cierre();
    const r = await db.query<{ ok: boolean }>(
      `select vence_el = (public.hoy_chile() - 1 + 60) ok from public.movimientos_patas where tipo = 'bono_racha'`,
    );
    expect(r.rows[0]!.ok).toBe(true);
  });
});

describe('alertas de fraude', () => {
  it('alerta una vez por día sospechoso', async () => {
    await db.query(
      `insert into public.pasos_diarios (perfil_id, fecha, pasos, fuente, sospechoso) values ($1, $2::date, 45000, 'x', true)`,
      [A, await menosDias(db, 1)],
    );
    expect((await cierre()).alertas).toBe(1);
    expect((await cierre()).alertas).toBe(0);
  });

  it('alerta por cuentas que comparten teléfono', async () => {
    await db.crearPersona(B);
    await db.exec(`update public.perfiles set device_id = 'ios:compartido'`);
    expect((await cierre()).alertas).toBe(2);
  });

  it('las alertas no son visibles desde la app', async () => {
    await db.exec(`update public.perfiles set device_id = 'ios:x'`);
    await db.crearPersona(B);
    await db.exec(`update public.perfiles set device_id = 'ios:x'`);
    await cierre();
    const r = await db.como(A, () =>
      db.query('select * from public.alertas_fraude').catch((e) => e),
    );
    expect((r as { code?: string }).code).toBe('42501');
  });
});

describe('historial_patas', () => {
  it('resume ganadas, gastadas, vencidas y por vencer', async () => {
    await ganar(10, 0);
    await ganar(8, 10);
    await ganar(6, 45);
    await debitar(3);
    await cierre();
    const r = await db.como(A, () =>
      db.query<{ r: Record<string, unknown> }>('select public.historial_patas() r'),
    );
    expect(r.rows[0]!.r).toMatchObject({
      saldo: 14,
      ganadas: 24,
      gastadas: 3,
      vencidas: 7,
      por_vencer: [{ cantidad: 8 }],
    });
    expect((r.rows[0]!.r.movimientos as unknown[]).length).toBe(5);
  });
});
