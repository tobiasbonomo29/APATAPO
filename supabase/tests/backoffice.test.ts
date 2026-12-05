import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, menosDias, type Db } from './db';

const ADMIN = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const PERSONA = '11111111-1111-1111-1111-111111111111';

let db: Db;

const comoAdmin = <T>(sql: string, params: unknown[] = []) =>
  db.como(ADMIN, async () => (await db.query<{ r: T }>(sql, params)).rows[0]?.r as T);

const auditoria = async () =>
  (
    await db.query<{ accion: string }>(
      `select accion from public.auditoria_admin order by creado_en`,
    )
  ).rows.map((r) => r.accion);

async function crearComercio() {
  const r = await db.query<{ id: string }>(
    `insert into public.comercios (nombre, rut, direccion, comuna, ubicacion, categoria, horario)
     values ('Café Ficticio', '76.000.000-0', 'Calle Ficticia 1', 'Ñuñoa',
             extensions.st_setsrid(extensions.st_makepoint(-70.6, -33.45), 4326)::extensions.geography,
             'otro', '{}'::jsonb) returning id`,
  );
  return r.rows[0]!.id;
}

const guardarDesafio = async (id: string | null = null, fin = 10) =>
  comoAdmin<string>(
    `select public.admin_guardar_desafio($1, 'Marca Ficticia', 'Caminemos', '', 100000, 5000,
       $2::date, $3::date, 'Botella', true) r`,
    [id, await menosDias(db, 0), await menosDias(db, -fin)],
  );

beforeEach(async () => {
  db = await crearDb();
  await db.crearUsuario(ADMIN);
  await db.query(
    `insert into public.administradores (user_id, correo) values ($1, 'admin@ejemplo.cl')`,
    [ADMIN],
  );
  await db.crearPersona(PERSONA);
});

describe('acceso', () => {
  it('solo quien está en administradores puede usar las funciones admin', async () => {
    expect(
      await db.como(
        PERSONA,
        async () => (await db.query<{ r: boolean }>(`select public.es_admin() r`)).rows[0]!.r,
      ),
    ).toBe(false);
    for (const sql of [
      `select public.admin_resumen()`,
      `select public.admin_usuarios()`,
      `select public.admin_parametros()`,
      `select public.admin_ajustar_patas('${PERSONA}', 100, 'Me regalo Patas')`,
    ]) {
      expect(await codigoDeError(db.como(PERSONA, () => db.query(sql)))).toBe('AP018');
    }
    expect(await comoAdmin<boolean>(`select public.es_admin() r`)).toBe(true);
  });

  it('la app no puede leer administradores ni auditoría', async () => {
    expect(
      await codigoDeError(db.como(PERSONA, () => db.query(`select * from public.administradores`))),
    ).toBe('42501');
    expect(
      await codigoDeError(db.como(PERSONA, () => db.query(`select * from public.auditoria_admin`))),
    ).toBe('42501');
  });
});

describe('comercios', () => {
  it('aprueba y clasifica un comercio pendiente, con auditoría', async () => {
    const id = await crearComercio();
    expect(
      (await comoAdmin<{ comercios_pendientes: number }>(`select public.admin_resumen() r`))
        .comercios_pendientes,
    ).toBe(1);
    await comoAdmin(`select public.admin_actualizar_comercio($1, 'aprobado', 'cafe')`, [id]);
    const lista = await comoAdmin<{ estado: string; categoria: string }[]>(
      `select public.admin_comercios('ficticio') r`,
    );
    expect(lista[0]).toMatchObject({ estado: 'aprobado', categoria: 'cafe' });
    expect(await auditoria()).toEqual(['comercio_actualizado']);
    await comoAdmin(`select public.admin_actualizar_comercio($1, 'pausado', null)`, [id]);
    const [pausado] = await comoAdmin<{ estado: string; categoria: string }[]>(
      `select public.admin_comercios() r`,
    );
    expect(pausado).toMatchObject({ estado: 'pausado', categoria: 'cafe' });
  });
});

describe('desafíos', () => {
  it('crea en borrador, activa uno solo a la vez y cierra', async () => {
    const a = await guardarDesafio();
    const b = await guardarDesafio();
    await comoAdmin(`select public.admin_activar_desafio($1)`, [a]);
    expect(await codigoDeError(comoAdmin(`select public.admin_activar_desafio($1)`, [b]))).toBe(
      'AP019',
    );
    // Un desafío activo ya no se edita.
    expect(await codigoDeError(guardarDesafio(a))).toBe('AP002');
    const r = await comoAdmin<{ cerrado: boolean }>(`select public.admin_cerrar_desafio($1) r`, [
      a,
    ]);
    expect(r.cerrado).toBe(true);
    await comoAdmin(`select public.admin_activar_desafio($1)`, [b]);
    const lista = await comoAdmin<{ id: string; estado: string }[]>(
      `select public.admin_desafios() r`,
    );
    expect(Object.fromEntries(lista.map((d) => [d.id, d.estado]))).toEqual({
      [a]: 'cerrado',
      [b]: 'activo',
    });
  });

  it('rechaza fechas inválidas y no activa desafíos ya terminados', async () => {
    expect(await codigoDeError(guardarDesafio(null, -1))).toBe('AP002');
    const viejo = await db.query<{ id: string }>(
      `insert into public.desafios (marca, titulo, meta_pasos, aporte_minimo, inicio, fin, premio)
       values ('M', 'Viejo', 10, 1, $1::date, $2::date, 'P') returning id`,
      [await menosDias(db, 10), await menosDias(db, 5)],
    );
    expect(
      await codigoDeError(
        comoAdmin(`select public.admin_activar_desafio($1)`, [viejo.rows[0]!.id]),
      ),
    ).toBe('AP002');
  });
});

describe('alertas, cuentas y ajustes', () => {
  it('revisa una alerta y bloquea la cuenta', async () => {
    await db.query(
      `insert into public.alertas_fraude (tipo, perfil_id, clave) values ('pasos_dia_sospechoso', $1, 'x')`,
      [PERSONA],
    );
    const abiertas = await comoAdmin<{ id: string; perfil_nombre: string }[]>(
      `select public.admin_alertas() r`,
    );
    expect(abiertas).toHaveLength(1);
    await comoAdmin(`select public.admin_revisar_alerta($1)`, [abiertas[0]!.id]);
    await comoAdmin(`select public.admin_cambiar_estado_perfil($1, 'bloqueado')`, [PERSONA]);
    expect(await comoAdmin(`select public.admin_alertas() r`)).toEqual([]);
    expect(
      await codigoDeError(db.como(PERSONA, () => db.query(`select public.resumen_inicio()`))),
    ).toBe('AP003');
    expect(await auditoria()).toEqual(['alerta_revisada', 'perfil_estado']);
  });

  it('ajusta Patas como movimiento con motivo y no deja el saldo negativo', async () => {
    expect(
      await comoAdmin<number>(
        `select public.admin_ajustar_patas($1, 20, 'Compensación por error') r`,
        [PERSONA],
      ),
    ).toBe(20);
    expect(
      await codigoDeError(
        comoAdmin(`select public.admin_ajustar_patas($1, -30, 'Corrección manual') r`, [PERSONA]),
      ),
    ).toBe('AP013');
    expect(
      await codigoDeError(comoAdmin(`select public.admin_ajustar_patas($1, 5, 'x') r`, [PERSONA])),
    ).toBe('AP002');
    expect(
      await comoAdmin<number>(`select public.admin_ajustar_patas($1, -5, 'Corrección manual') r`, [
        PERSONA,
      ]),
    ).toBe(15);
    const usuarios = await comoAdmin<{ saldo: number }[]>(
      `select public.admin_usuarios('Persona') r`,
    );
    expect(usuarios[0]!.saldo).toBe(15);
  });
});

describe('parámetros', () => {
  it('edita respetando tipo, enteros no negativos y el máximo de 30 días', async () => {
    await comoAdmin(`select public.admin_actualizar_parametro('tope_diario_patas', '20'::jsonb)`);
    const tope = (
      await comoAdmin<{ clave: string; valor: number }[]>(`select public.admin_parametros() r`)
    ).find((p) => p.clave === 'tope_diario_patas');
    expect(tope!.valor).toBe(20);
    for (const [clave, valor] of [
      ['tope_diario_patas', '"20"'],
      ['tope_diario_patas', '-1'],
      ['tope_diario_patas', '1.5'],
      ['dias_atras_pasos', '31'],
      ['no_existe', '1'],
    ]) {
      expect(
        await codigoDeError(
          comoAdmin(`select public.admin_actualizar_parametro($1, $2::jsonb)`, [clave, valor]),
        ),
      ).toBe('AP002');
    }
    expect(await auditoria()).toEqual(['parametro_actualizado']);
  });
});
