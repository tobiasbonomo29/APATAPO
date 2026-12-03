import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, hoy, menosDias, type Db } from './db';

const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';
const C = '33333333-3333-3333-3333-333333333333';

let db: Db;

const pasos = async (perfil: string, diasAtras: number, n: number, sospechoso = false) =>
  db.query(
    `insert into public.pasos_diarios (perfil_id, fecha, pasos, fuente, sospechoso) values ($1, $2::date, $3, 'x', $4)`,
    [perfil, await menosDias(db, diasAtras), n, sospechoso],
  );

const crearDesafio = async (opciones: {
  meta: number;
  minimo: number;
  desde: number;
  hasta: number;
  estado?: string;
  requiereMeta?: boolean;
}) => {
  const r = await db.query<{ id: string }>(
    `insert into public.desafios (marca, titulo, meta_pasos, aporte_minimo, inicio, fin, premio, estado, requiere_meta)
     values ('Marca Ficticia', 'Caminemos juntos', $1, $2, $3::date, $4::date, 'Botella reutilizable', $5::public.estado_desafio, $6)
     returning id`,
    [
      opciones.meta,
      opciones.minimo,
      await menosDias(db, opciones.desde),
      await menosDias(db, opciones.hasta),
      opciones.estado ?? 'activo',
      opciones.requiereMeta ?? true,
    ],
  );
  return r.rows[0]!.id;
};

beforeEach(async () => {
  db = await crearDb();
  await db.crearPersona(A);
  await db.crearPersona(B);
  await db.crearUsuario(C);
  await db.como(C, () =>
    db.query(`select public.completar_onboarding('Carla', '1990-01-01', 'Providencia')`),
  );
});

describe('desafio_activo', () => {
  it('sin desafío activo devuelve null', async () => {
    const r = await db.como(A, () => db.query<{ r: unknown }>('select public.desafio_activo() r'));
    expect(r.rows[0]!.r).toBeNull();
  });

  it('muestra progreso colectivo, aporte propio y ranking de comunas', async () => {
    await crearDesafio({ meta: 100000, minimo: 10000, desde: 5, hasta: -5 });
    await pasos(A, 2, 8000);
    await pasos(A, 1, 4000);
    await pasos(B, 1, 3000);
    await pasos(C, 1, 20000);
    await pasos(B, 9, 50000); // antes del desafío: no cuenta
    await pasos(A, 3, 45000, true); // sospechoso: no cuenta

    const r = await db.como(A, () =>
      db.query<{ r: Record<string, unknown> }>('select public.desafio_activo() r'),
    );
    expect(r.rows[0]!.r).toMatchObject({
      progreso_colectivo: 35000,
      aporte_propio: 12000,
      ranking_comunas: [
        { comuna: 'Providencia', pasos: 20000 },
        { comuna: 'Ñuñoa', pasos: 15000 },
      ],
    });
  });

  it('solo puede haber un desafío activo', async () => {
    await crearDesafio({ meta: 1, minimo: 1, desde: 1, hasta: 0 });
    expect(await codigoDeError(crearDesafio({ meta: 1, minimo: 1, desde: 1, hasta: 0 }))).toBe(
      '23505',
    );
  });

  it('los borradores no se ven desde la app', async () => {
    await crearDesafio({ meta: 1, minimo: 1, desde: 1, hasta: 0, estado: 'borrador' });
    const r = await db.como(A, () => db.query('select id from public.desafios'));
    expect(r.rows).toHaveLength(0);
  });
});

describe('cerrar_desafio', () => {
  it('premia a quien aportó el mínimo si se cumplió la meta colectiva', async () => {
    const id = await crearDesafio({ meta: 30000, minimo: 10000, desde: 10, hasta: 8 });
    await pasos(A, 9, 15000);
    await pasos(B, 9, 9999);
    await pasos(C, 9, 10000);
    const r = await db.query<{ r: Record<string, unknown> }>('select public.cerrar_desafio($1) r', [
      id,
    ]);
    expect(r.rows[0]!.r).toMatchObject({ meta_cumplida: true, ganadores: 2 });

    const p = await db.query<{ perfil_id: string; premio_ganado: boolean }>(
      'select perfil_id, premio_ganado from public.participaciones order by perfil_id',
    );
    expect(p.rows.map((x) => x.premio_ganado)).toEqual([true, false, true]);
  });

  it('si no se cumple la meta y el desafío la requiere, nadie gana', async () => {
    const id = await crearDesafio({ meta: 1_000_000, minimo: 1000, desde: 10, hasta: 8 });
    await pasos(A, 9, 15000);
    const r = await db.query<{ r: Record<string, unknown> }>('select public.cerrar_desafio($1) r', [
      id,
    ]);
    expect(r.rows[0]!.r).toMatchObject({ meta_cumplida: false, ganadores: 0 });
  });

  it('con requiere_meta = false basta el aporte mínimo', async () => {
    const id = await crearDesafio({
      meta: 1_000_000,
      minimo: 1000,
      desde: 10,
      hasta: 8,
      requiereMeta: false,
    });
    await pasos(A, 9, 15000);
    const r = await db.query<{ r: Record<string, unknown> }>('select public.cerrar_desafio($1) r', [
      id,
    ]);
    expect(r.rows[0]!.r).toMatchObject({ ganadores: 1 });
  });

  it('cerrar_desafios_vencidos espera el margen de sincronización tardía', async () => {
    await crearDesafio({ meta: 1, minimo: 1, desde: 10, hasta: 5 });
    const hoyStr = await hoy(db);
    // Terminó hace 5 días: con 7 días de margen todavía no se cierra.
    let r = await db.query<{ n: number }>('select public.cerrar_desafios_vencidos($1::date) n', [
      hoyStr,
    ]);
    expect(r.rows[0]!.n).toBe(0);
    r = await db.query<{ n: number }>(`select public.cerrar_desafios_vencidos(($1::date + 3)) n`, [
      hoyStr,
    ]);
    expect(r.rows[0]!.n).toBe(1);
  });

  it('mi_ultimo_desafio informa si la persona ganó', async () => {
    const id = await crearDesafio({ meta: 1000, minimo: 1000, desde: 10, hasta: 8 });
    await pasos(A, 9, 5000);
    await db.query('select public.cerrar_desafio($1)', [id]);
    const r = await db.como(A, () =>
      db.query<{ r: Record<string, unknown> }>('select public.mi_ultimo_desafio() r'),
    );
    expect(r.rows[0]!.r).toMatchObject({ premio_ganado: true, pasos_aportados: 5000 });
  });
});
