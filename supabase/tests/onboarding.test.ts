import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, type Db } from './db';

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';

let db: Db;
beforeEach(async () => {
  db = await crearDb();
  await db.crearUsuario(A);
});

const onboarding = (fecha: string) =>
  db.como(A, () =>
    db.query(`select public.completar_onboarding('Ana', $1::date, 'Ñuñoa')`, [fecha]),
  );

const fechaHace = async (expr: string) =>
  (await db.query<{ f: string }>(`select (public.hoy_chile() - interval '${expr}')::date::text f`))
    .rows[0]!.f;

describe('completar_onboarding', () => {
  it('guarda los datos de una persona mayor de edad', async () => {
    await onboarding('1990-05-10');
    const r = await db.query(
      `select nombre, comuna, fecha_nacimiento::text f from public.perfiles where id = '${A}'`,
    );
    expect(r.rows[0]).toEqual({ nombre: 'Ana', comuna: 'Ñuñoa', f: '1990-05-10' });
  });

  it('acepta a quien cumple 18 hoy y rechaza a quien los cumple mañana', async () => {
    const cumpleManana = await fechaHace('18 years - 1 day');
    expect(await codigoDeError(onboarding(cumpleManana))).toBe('AP001');

    const cumpleHoy = await fechaHace('18 years');
    expect(await codigoDeError(onboarding(cumpleHoy))).toBeNull();
  });

  it('a un menor no se le guarda la fecha de nacimiento', async () => {
    await codigoDeError(onboarding(await fechaHace('10 years')));
    const r = await db.query(`select fecha_nacimiento from public.perfiles where id = '${A}'`);
    expect(r.rows[0]).toEqual({ fecha_nacimiento: null });
  });

  it('la fecha de nacimiento no se puede cambiar una vez guardada', async () => {
    await onboarding('1990-05-10');
    await onboarding('1980-01-01');
    const r = await db.query(
      `select fecha_nacimiento::text f from public.perfiles where id = '${A}'`,
    );
    expect(r.rows[0]).toEqual({ f: '1990-05-10' });
  });

  it('rechaza datos inválidos', async () => {
    const r = await db.como(A, () =>
      codigoDeError(db.query(`select public.completar_onboarding('A', '1990-01-01', 'Ñuñoa')`)),
    );
    expect(r).toBe('AP002');
  });

  it('una cuenta bloqueada no puede operar', async () => {
    await db.exec(`update public.perfiles set estado = 'bloqueado' where id = '${A}'`);
    expect(await codigoDeError(onboarding('1990-05-10'))).toBe('AP003');
  });

  it('sin sesión no se puede llamar', async () => {
    await db.exec('set role authenticated');
    const r = await codigoDeError(
      db.query(`select public.completar_onboarding('Ana', '1990-01-01', 'Ñuñoa')`),
    );
    await db.exec('reset role');
    expect(r).toBe('AP004');
  });
});

describe('registrar_dispositivo', () => {
  it('avisa cuando el mismo teléfono ya tiene otra cuenta', async () => {
    await db.crearUsuario(B);
    const registrar = (id: string) =>
      db.como(id, () =>
        db.query<{ r: boolean }>(`select public.registrar_dispositivo('dispositivo-123') r`),
      );
    expect((await registrar(A)).rows[0]!.r).toBe(false);
    expect((await registrar(B)).rows[0]!.r).toBe(true);
  });
});
