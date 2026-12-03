import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, type Db } from './db';

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';

let db: Db;
beforeEach(async () => {
  db = await crearDb();
  await db.crearUsuario(A, { celular: '+56900000001', confirmado: true });
  await db.crearUsuario(B);
});

const movimiento = (sql: string) => db.exec(`insert into public.movimientos_patas ${sql}`);

describe('perfiles', () => {
  it('se crean al registrarse; quien entra con celular confirmado queda verificado', async () => {
    const r = await db.query<{ id: string; celular_verificado: boolean }>(
      'select id, celular_verificado from public.perfiles order by id',
    );
    expect(r.rows).toEqual([
      { id: A, celular_verificado: true },
      { id: B, celular_verificado: false },
    ]);
  });

  it('el celular queda verificado cuando Supabase confirma el OTP después del alta', async () => {
    await db.exec(`update auth.users set phone = '+56911111111' where id = '${B}'`);
    let r = await db.query<{ v: boolean }>(
      `select celular_verificado v from public.perfiles where id = '${B}'`,
    );
    expect(r.rows[0]!.v).toBe(false);

    await db.exec(`update auth.users set phone_confirmed_at = now() where id = '${B}'`);
    r = await db.query<{ v: boolean }>(
      `select celular_verificado v from public.perfiles where id = '${B}'`,
    );
    expect(r.rows[0]!.v).toBe(true);
  });
});

describe('movimientos_patas', () => {
  it('valida el signo según el tipo, el motivo de los ajustes y el vencimiento de lo ganado', async () => {
    const errores = await Promise.all([
      codigoDeError(
        movimiento(
          `(perfil_id, tipo, cantidad, origen, vence_el) values ('${A}','ganada',-1,'pasos', current_date)`,
        ),
      ),
      codigoDeError(
        movimiento(`(perfil_id, tipo, cantidad, origen) values ('${A}','gastada',5,'canje')`),
      ),
      codigoDeError(movimiento(`(perfil_id, tipo, cantidad) values ('${A}','ajuste',5)`)),
      codigoDeError(
        movimiento(`(perfil_id, tipo, cantidad, origen) values ('${A}','ganada',5,'pasos')`),
      ),
    ]);
    expect(errores).toEqual(['23514', '23514', '23514', '23514']);
  });

  it('es de solo agregar: no se puede editar ni borrar directo', async () => {
    await movimiento(`(perfil_id, tipo, cantidad, motivo) values ('${A}','ajuste',3,'Prueba')`);
    expect(await codigoDeError(db.exec('update public.movimientos_patas set cantidad = 99'))).toBe(
      'P0001',
    );
    expect(await codigoDeError(db.exec('delete from public.movimientos_patas'))).toBe('P0001');
  });

  it('se borra en cascada al eliminar la cuenta', async () => {
    await movimiento(`(perfil_id, tipo, cantidad, motivo) values ('${A}','ajuste',3,'Prueba')`);
    await db.exec(`delete from auth.users where id = '${A}'`);
    const r = await db.query<{ n: number }>('select count(*)::int n from public.movimientos_patas');
    expect(r.rows[0]!.n).toBe(0);
  });
});

describe('RLS', () => {
  beforeEach(async () => {
    await movimiento(`(perfil_id, tipo, cantidad, origen, vence_el) values
      ('${A}','ganada',10,'pasos', current_date + 60), ('${B}','ganada',3,'pasos', current_date + 60)`);
  });

  it('cada persona ve solo sus datos y su saldo', async () => {
    const saldos = await db.como(A, () => db.query('select perfil_id, saldo from public.saldos'));
    expect(saldos.rows).toEqual([{ perfil_id: A, saldo: 10 }]);
    const perfiles = await db.como(A, () => db.query('select id from public.perfiles'));
    expect(perfiles.rows).toHaveLength(1);
  });

  it('la app no ve los umbrales de antifraude', async () => {
    const r = await db.como(A, () =>
      db.query<{ clave: string }>('select clave from public.parametros'),
    );
    const claves = r.rows.map((f) => f.clave);
    expect(claves).toContain('pasos_por_pata');
    expect(claves).not.toContain('pasos_dia_sospechoso');
    expect(claves).not.toContain('limitar_pasos_desde_registro');
  });

  it('la app no puede escribir saldos, pasos ni su perfil', async () => {
    const intentos = await db.como(A, async () => [
      await codigoDeError(
        movimiento(`(perfil_id, tipo, cantidad, motivo) values ('${A}','ajuste',1000,'yo')`),
      ),
      await codigoDeError(
        db.exec(
          `insert into public.pasos_diarios (perfil_id, fecha, pasos, fuente) values ('${A}', current_date, 1, 'x')`,
        ),
      ),
      await codigoDeError(db.exec('update public.perfiles set celular_verificado = true')),
      await codigoDeError(db.exec("update public.parametros set valor = '1'")),
    ]);
    expect(intentos).toEqual(['42501', '42501', '42501', '42501']);
  });

  it('las funciones internas no se pueden llamar desde la app', async () => {
    const r = await db.como(A, () =>
      codigoDeError(db.query(`select public.patas_por_pasos(100000)`)),
    );
    expect(r).toBe('42501');
  });

  it('dias_atras_pasos nunca supera 30', async () => {
    expect(
      await codigoDeError(
        db.exec(`update public.parametros set valor = '31' where clave = 'dias_atras_pasos'`),
      ),
    ).toBe('23514');
  });
});
