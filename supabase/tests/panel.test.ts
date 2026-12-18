import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, type Db } from './db';

const DUENO = '44444444-4444-4444-4444-444444444444';
const CAJERO = '33333333-3333-3333-3333-333333333333';
const OTRO = '55555555-5555-5555-5555-555555555555';
const PERSONA = '11111111-1111-1111-1111-111111111111';

const HORARIO = {
  lun: [{ abre: '08:00', cierra: '20:00' }],
  sab: [{ abre: '20:00', cierra: '02:00' }],
};

let db: Db;

const como = <T>(quien: string, sql: string, params: unknown[] = []) =>
  db.como(quien, async () => (await db.query<{ r: T }>(sql, params)).rows[0]?.r as T);

const registrar = (quien: string, cambios: Partial<Record<string, unknown>> = {}) => {
  const d = {
    nombre: 'Café Ficticio',
    rut: '76.086.428-5',
    direccion: 'Calle Ficticia 123',
    comuna: 'Ñuñoa',
    lat: -33.4569,
    lng: -70.5975,
    categoria: 'cafe',
    horario: HORARIO,
    ...cambios,
  };
  return como<string>(
    quien,
    `select public.registrar_comercio($1, $2, $3, $4, $5, $6, $7::public.categoria_comercio, $8::jsonb) r`,
    [d.nombre, d.rut, d.direccion, d.comuna, d.lat, d.lng, d.categoria, JSON.stringify(d.horario)],
  );
};

beforeEach(async () => {
  db = await crearDb();
  await db.crearUsuario(DUENO, { correo: 'dueno@ejemplo.cl' });
  await db.crearUsuario(CAJERO, { correo: 'cajero@ejemplo.cl' });
  await db.crearUsuario(OTRO, { correo: 'otro@ejemplo.cl' });
});

describe('rut_valido y horario_valido', () => {
  it('valida el dígito verificador', async () => {
    const r = await db.query<{ a: boolean; b: boolean; c: boolean; d: boolean }>(
      `select public.rut_valido('76086428-5') a, public.rut_valido('76086428-4') b,
              public.rut_valido('11111111-1') c, public.rut_valido('76.086.428-5') d`,
    );
    expect(r.rows[0]).toEqual({ a: true, b: false, c: true, d: false });
  });

  it('acepta tramos que cruzan la medianoche y rechaza días u horas inválidas', async () => {
    const v = async (h: unknown) =>
      (
        await db.query<{ v: boolean }>(`select public.horario_valido($1::jsonb) v`, [
          JSON.stringify(h),
        ])
      ).rows[0]!.v;
    expect(await v(HORARIO)).toBe(true);
    expect(await v({ lun: [{ abre: '09:00', cierra: '24:00' }] })).toBe(true);
    expect(await v({ lunes: [] })).toBe(false);
    expect(await v({ lun: [{ abre: '9:00', cierra: '18:00' }] })).toBe(false);
    expect(await v({ lun: [{ abre: '09:00', cierra: '09:00' }] })).toBe(false);
  });
});

describe('registrar_comercio', () => {
  it('crea el comercio pendiente con quien registra como dueño (RUT normalizado en la web)', async () => {
    expect(await codigoDeError(registrar(DUENO))).toBe('AP002');
    const id = await registrar(DUENO, { rut: '76086428-5' });
    const mios = await como<{ id: string; estado: string; rol: string }[]>(
      DUENO,
      `select public.mis_comercios() r`,
    );
    expect(mios).toEqual([{ id, nombre: 'Café Ficticio', estado: 'pendiente', rol: 'dueno' }]);
    expect(await como(OTRO, `select public.mis_comercios() r`)).toEqual([]);
  });

  it('rechaza coordenadas fuera de Chile y horarios inválidos', async () => {
    expect(await codigoDeError(registrar(DUENO, { rut: '76086428-5', lat: 40.4, lng: -3.7 }))).toBe(
      'AP002',
    );
    expect(await codigoDeError(registrar(DUENO, { rut: '76086428-5', horario: { x: [] } }))).toBe(
      'AP002',
    );
  });
});

describe('panel', () => {
  let comercio: string;

  beforeEach(async () => {
    comercio = await registrar(DUENO, { rut: '76086428-5' });
    await db.query(`select public.agregar_cajero($1, $2, 'Cajero@Ejemplo.cl')`, [comercio, CAJERO]);
  });

  it('el dueño crea y edita premios; el cajero solo los ve', async () => {
    const premio = await como<string>(
      DUENO,
      `select public.guardar_premio($1, null, 'Café cortado', 'Chico', 10, 5, true) r`,
      [comercio],
    );
    await como(
      DUENO,
      `select public.guardar_premio($1, $2, 'Café cortado', 'Chico', 12, 3, false)`,
      [comercio, premio],
    );
    const panel = await como<{
      rol: string;
      premios: { precio_patas: number; cupo_diario: number; activo: boolean }[];
    }>(CAJERO, `select public.panel_comercio($1) r`, [comercio]);
    expect(panel.rol).toBe('cajero');
    expect(panel.premios[0]).toMatchObject({ precio_patas: 12, cupo_diario: 3, activo: false });
    expect(
      await codigoDeError(
        como(CAJERO, `select public.guardar_premio($1, null, 'Otro', '', 5, 5, true)`, [comercio]),
      ),
    ).toBe('AP018');
    expect(await codigoDeError(como(OTRO, `select public.panel_comercio($1)`, [comercio]))).toBe(
      'AP018',
    );
    expect(
      await codigoDeError(
        como(DUENO, `select public.guardar_premio($1, null, 'X', '', 0, 5, true)`, [comercio]),
      ),
    ).toBe('AP002');
  });

  it('el dueño cambia y quita la foto; solo rutas de la carpeta de su comercio', async () => {
    const ruta = `${comercio}/0b6f2c1e-8a4d-4c3b-9e21-5f7a6d8c9b10.jpg`;
    const otra = `${comercio}/1c7e3d2f-9b5e-4d4c-8f32-6e8b7e9d0c21.webp`;

    expect(
      await como(DUENO, `select public.actualizar_foto_comercio($1, $2) r`, [comercio, ruta]),
    ).toBeNull();
    // Devuelve la anterior, para borrarla de Storage.
    expect(
      await como(DUENO, `select public.actualizar_foto_comercio($1, $2) r`, [comercio, otra]),
    ).toBe(ruta);
    const panel = await como<{ fotos: string[] }>(DUENO, `select public.panel_comercio($1) r`, [
      comercio,
    ]);
    expect(panel.fotos).toEqual([otra]);

    for (const mala of [
      `55555555-5555-5555-5555-555555555555/0b6f2c1e-8a4d-4c3b-9e21-5f7a6d8c9b10.jpg`,
      `${comercio}/../x.jpg`,
      `${comercio}/0b6f2c1e-8a4d-4c3b-9e21-5f7a6d8c9b10.gif`,
      'https://ejemplo.cl/foto.jpg',
    ]) {
      expect(
        await codigoDeError(
          como(DUENO, `select public.actualizar_foto_comercio($1, $2)`, [comercio, mala]),
        ),
      ).toBe('AP020');
    }
    expect(
      await codigoDeError(
        como(CAJERO, `select public.actualizar_foto_comercio($1, $2)`, [comercio, ruta]),
      ),
    ).toBe('AP018');

    expect(
      await como(DUENO, `select public.actualizar_foto_comercio($1, null) r`, [comercio]),
    ).toBe(otra);
    expect(
      (await como<{ fotos: string[] }>(DUENO, `select public.panel_comercio($1) r`, [comercio]))
        .fotos,
    ).toEqual([]);
  });

  it('comercio_de_ruta solo acepta una carpeta con uuid', async () => {
    expect(
      await como(DUENO, `select public.comercio_de_ruta($1) r`, [`${comercio}/foto.jpg`]),
    ).toBe(comercio);
    expect(await como(DUENO, `select public.comercio_de_ruta('nada/foto.jpg') r`)).toBeNull();
    expect(await como(DUENO, `select public.comercio_de_ruta('foto.jpg') r`)).toBeNull();
  });

  it('el dueño ve el equipo y quita cajeros; no puede quitarse a sí mismo', async () => {
    const equipo = await como<{ correo: string; rol: string }[]>(
      DUENO,
      `select public.equipo_comercio($1) r`,
      [comercio],
    );
    expect(equipo.map((e) => [e.correo, e.rol])).toEqual([
      ['dueno@ejemplo.cl', 'dueno'],
      ['cajero@ejemplo.cl', 'cajero'],
    ]);
    expect(await codigoDeError(como(CAJERO, `select public.equipo_comercio($1)`, [comercio]))).toBe(
      'AP018',
    );
    await como(DUENO, `select public.quitar_cajero($1, $2)`, [comercio, DUENO]);
    await como(DUENO, `select public.quitar_cajero($1, $2)`, [comercio, CAJERO]);
    expect(await como(DUENO, `select public.equipo_comercio($1) r`, [comercio])).toHaveLength(1);
    expect(await codigoDeError(como(CAJERO, `select public.panel_comercio($1)`, [comercio]))).toBe(
      'AP018',
    );
  });

  it('agregar_cajero y usuario_por_correo no se pueden llamar desde la app ni la web', async () => {
    expect(
      await codigoDeError(
        como(DUENO, `select public.agregar_cajero($1, $2, 'x@y.cl')`, [comercio, OTRO]),
      ),
    ).toBe('42501');
    expect(
      await codigoDeError(como(DUENO, `select public.usuario_por_correo('otro@ejemplo.cl')`)),
    ).toBe('42501');
    expect(
      (await db.query<{ id: string }>(`select public.usuario_por_correo(' OTRO@ejemplo.cl ') id`))
        .rows[0]!.id,
    ).toBe(OTRO);
  });

  it('actualiza el horario y calcula métricas de canjes validados', async () => {
    await como(DUENO, `select public.actualizar_horario_comercio($1, $2::jsonb)`, [
      comercio,
      JSON.stringify({ dom: [] }),
    ]);
    expect(
      await codigoDeError(
        como(DUENO, `select public.actualizar_horario_comercio($1, '[]'::jsonb)`, [comercio]),
      ),
    ).toBe('AP002');

    const premio = await como<string>(
      DUENO,
      `select public.guardar_premio($1, null, 'Café', '', 10, 5, true) r`,
      [comercio],
    );
    await db.crearPersona(PERSONA);
    await db.query(
      `insert into public.canjes (perfil_id, premio_id, comercio_id, codigo, precio_patas, fecha, expira_en, estado, validado_en)
       values ($1, $2, $3, '1234', 10, public.hoy_chile(), now(), 'validado', now())`,
      [PERSONA, premio, comercio],
    );
    const m = await como<{
      canjes_hoy: number;
      patas_30_dias: number;
      por_dia: unknown[];
      por_premio: unknown[];
    }>(DUENO, `select public.metricas_comercio($1) r`, [comercio]);
    expect(m).toMatchObject({
      canjes_hoy: 1,
      patas_30_dias: 10,
      por_premio: [{ premio: 'Café', canjes: 1 }],
    });
    expect(m.por_dia).toHaveLength(14);
    expect(
      await codigoDeError(como(CAJERO, `select public.metricas_comercio($1)`, [comercio])),
    ).toBe('AP018');
  });
});
