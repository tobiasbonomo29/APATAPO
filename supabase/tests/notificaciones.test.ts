import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, menosDias, type Db } from './db';

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';

let db: Db;

type Aviso = { id: string; tipo: string; datos: Record<string, unknown>; leida: boolean };

const avisos = (id: string) =>
  db.como(
    id,
    async () => (await db.query<{ r: Aviso[] }>(`select public.mis_notificaciones() r`)).rows[0]!.r,
  );

const sinLeer = (id: string) =>
  db.como(
    id,
    async () =>
      (await db.query<{ n: number }>(`select public.notificaciones_sin_leer() n`)).rows[0]!.n,
  );

async function canjePendiente(perfil: string) {
  const c = await db.query<{ id: string }>(
    `insert into public.comercios (nombre, rut, direccion, comuna, ubicacion, categoria, horario, estado)
     values ('Café Ficticio', '76.000.000-0', 'Calle Ficticia 1', 'Ñuñoa',
             extensions.st_setsrid(extensions.st_makepoint(-70.6, -33.45), 4326)::extensions.geography,
             'cafe', '{}'::jsonb, 'aprobado') returning id`,
  );
  const comercio = c.rows[0]!.id;
  const p = await db.query<{ id: string }>(
    `insert into public.premios (comercio_id, titulo, precio_patas, cupo_diario) values ($1, 'Café cortado', 10, 5) returning id`,
    [comercio],
  );
  const r = await db.query<{ id: string }>(
    `insert into public.canjes (perfil_id, premio_id, comercio_id, codigo, precio_patas, fecha, expira_en)
     values ($1, $2, $3, '1234', 10, public.hoy_chile(), now() + interval '3 minutes') returning id`,
    [perfil, p.rows[0]!.id, comercio],
  );
  return r.rows[0]!.id;
}

const validarCanje = (id: string) =>
  db.query(`update public.canjes set estado = 'validado', validado_en = now() where id = $1`, [id]);

beforeEach(async () => {
  db = await crearDb();
  await db.crearPersona(A);
  await db.crearPersona(B);
});

describe('notificaciones', () => {
  it('avisa cuando se valida un canje, una sola vez', async () => {
    const canje = await canjePendiente(A);
    expect(await avisos(A)).toEqual([]);
    await validarCanje(canje);
    await db.query(`update public.canjes set estado = 'validado' where id = $1`, [canje]);
    const lista = await avisos(A);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({
      tipo: 'canje_validado',
      leida: false,
      datos: { premio: 'Café cortado', comercio: 'Café Ficticio', patas: 10 },
    });
    expect(await avisos(B)).toEqual([]);
  });

  it('no avisa por canjes cancelados', async () => {
    const canje = await canjePendiente(A);
    await db.query(`update public.canjes set estado = 'cancelado' where id = $1`, [canje]);
    expect(await avisos(A)).toEqual([]);
  });

  it('avisa a quien gana el premio de un desafío al cerrarlo', async () => {
    const d = await db.query<{ id: string }>(
      `insert into public.desafios (marca, titulo, meta_pasos, aporte_minimo, inicio, fin, premio, estado)
       values ('Marca Ficticia', 'Caminemos', 1000, 500, $1::date, $2::date, 'Botella', 'activo') returning id`,
      [await menosDias(db, 5), await menosDias(db, 1)],
    );
    for (const [perfil, n] of [
      [A, 800],
      [B, 300],
    ] as const) {
      await db.query(
        `insert into public.pasos_diarios (perfil_id, fecha, pasos, fuente) values ($1, $2::date, $3, 'x')`,
        [perfil, await menosDias(db, 2), n],
      );
    }
    await db.query(`select public.cerrar_desafio($1)`, [d.rows[0]!.id]);
    expect((await avisos(A)).map((a) => a.tipo)).toEqual(['premio_desafio']);
    expect(await avisos(B)).toEqual([]);
  });

  it('cuenta las no leídas y las marca como leídas', async () => {
    await validarCanje(await canjePendiente(A));
    expect(await sinLeer(A)).toBe(1);
    await db.como(A, () => db.query(`select public.marcar_notificaciones_leidas()`));
    expect(await sinLeer(A)).toBe(0);
    expect((await avisos(A))[0]!.leida).toBe(true);
  });

  it('la app no puede escribir avisos', async () => {
    const error = await codigoDeError(
      db.como(A, () =>
        db.query(
          `insert into public.notificaciones (perfil_id, tipo, referencia_id) values ($1, 'canje_validado', gen_random_uuid())`,
          [A],
        ),
      ),
    );
    expect(error).toBe('42501');
  });
});

describe('avisar_patas_por_vencer', () => {
  const ganar = async (perfil: string, patas: number, venceEnDias: number) =>
    db.query(
      `insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, vence_el, motivo)
       values ($1, 'ganada', $2, 'pasos', public.hoy_chile() + $3::int, 'x')`,
      [perfil, patas, venceEnDias],
    );
  const gastar = async (perfil: string, patas: number) =>
    db.query(
      `insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, motivo) values ($1, 'gastada', $2, 'canje', 'x')`,
      [perfil, -patas],
    );
  const avisar = async () =>
    (await db.query<{ n: number }>(`select public.avisar_patas_por_vencer() n`)).rows[0]!.n;

  it('avisa el total que vence dentro de la ventana, sin contar lo ya gastado', async () => {
    await ganar(A, 10, 3);
    await ganar(A, 5, 6);
    await ganar(A, 8, 30);
    await gastar(A, 4);
    expect(await avisar()).toBe(1);
    const lista = await avisos(A);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({ tipo: 'patas_por_vencer', datos: { patas: 11, dias: 7 } });
  });

  it('avisa una sola vez por semana', async () => {
    await ganar(A, 10, 3);
    expect(await avisar()).toBe(1);
    await ganar(A, 2, 4);
    expect(await avisar()).toBe(0);
    expect(await avisos(A)).toHaveLength(1);
  });

  it('no avisa si lo que vence ya se gastó o vence más adelante', async () => {
    await ganar(A, 10, 3);
    await gastar(A, 10);
    await ganar(B, 10, 20);
    expect(await avisar()).toBe(0);
  });
});

describe('tokens_push', () => {
  const TOKEN = 'ExponentPushToken[abc123]';
  const registrar = (perfil: string, token = TOKEN, plataforma = 'ios') =>
    db.como(perfil, () =>
      db.query(`select public.registrar_token_push($1, $2)`, [token, plataforma]),
    );
  const duenos = async () =>
    (await db.query<{ perfil_id: string }>(`select perfil_id from public.tokens_push`)).rows.map(
      (r) => r.perfil_id,
    );

  it('registra el token y lo pasa a la última cuenta que inicia sesión en el teléfono', async () => {
    await registrar(A);
    await registrar(A);
    expect(await duenos()).toEqual([A]);
    await registrar(B);
    expect(await duenos()).toEqual([B]);
  });

  it('rechaza tokens o plataformas inválidas', async () => {
    expect(await codigoDeError(registrar(A, 'cualquier-cosa'))).toBe('AP002');
    expect(await codigoDeError(registrar(A, TOKEN, 'web'))).toBe('AP002');
  });

  it('cada cuenta solo borra su propio token y no puede leer la tabla', async () => {
    await registrar(A);
    await db.como(B, () => db.query(`select public.eliminar_token_push($1)`, [TOKEN]));
    expect(await duenos()).toEqual([A]);
    expect(
      await codigoDeError(db.como(A, () => db.query(`select * from public.tokens_push`))),
    ).toBe('42501');
    await db.como(A, () => db.query(`select public.eliminar_token_push($1)`, [TOKEN]));
    expect(await duenos()).toEqual([]);
  });
});
