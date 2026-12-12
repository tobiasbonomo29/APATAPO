import { beforeEach, describe, expect, it } from 'vitest';
import { codigoDeError, crearDb, type Db } from './db';

const PERSONA = '11111111-1111-1111-1111-111111111111';
const OTRA = '22222222-2222-2222-2222-222222222222';
const CAJERO = '33333333-3333-3333-3333-333333333333';
const DUENO = '44444444-4444-4444-4444-444444444444';
const CAJERO_AJENO = '55555555-5555-5555-5555-555555555555';

const SIEMPRE_ABIERTO = JSON.stringify(
  Object.fromEntries(
    ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'].map((d) => [
      d,
      [{ abre: '00:00', cierra: '24:00' }],
    ]),
  ),
);

// Plaza Ñuñoa (aprox.) y puntos cercanos
const PLAZA = { lat: -33.4569, lng: -70.5975 };

let db: Db;
let comercio: string;
let otroComercio: string;
let cafe: string;
let torta: string;

async function crearComercio(
  nombre: string,
  lat: number,
  lng: number,
  horario = SIEMPRE_ABIERTO,
  categoria = 'cafe',
) {
  const r = await db.query<{ id: string }>(
    `insert into public.comercios (nombre, rut, direccion, comuna, ubicacion, categoria, horario, estado)
     values ($1, '76.000.000-0', 'Calle Ficticia 123', 'Ñuñoa',
             extensions.st_setsrid(extensions.st_makepoint($3, $2), 4326)::extensions.geography,
             $5::public.categoria_comercio, $4::jsonb, 'aprobado')
     returning id`,
    [nombre, lat, lng, horario, categoria],
  );
  return r.rows[0]!.id;
}

async function crearPremio(comercioId: string, titulo: string, precio: number, cupo: number) {
  const r = await db.query<{ id: string }>(
    `insert into public.premios (comercio_id, titulo, precio_patas, cupo_diario) values ($1, $2, $3, $4) returning id`,
    [comercioId, titulo, precio, cupo],
  );
  return r.rows[0]!.id;
}

async function personaConSaldo(id: string, saldo: number) {
  await db.crearUsuario(id, {
    celular: `+569${id.slice(0, 8).replace(/\D/g, '0')}`,
    confirmado: true,
  });
  await db.como(id, () =>
    db.query(`select public.completar_onboarding('Persona', '1990-01-01', 'Ñuñoa')`),
  );
  if (saldo > 0) {
    await db.query(
      `insert into public.movimientos_patas (perfil_id, tipo, cantidad, motivo) values ($1, 'ajuste', $2, 'Saldo de prueba')`,
      [id, saldo],
    );
  }
}

const saldo = async (id: string) =>
  (await db.query<{ s: number }>(`select public.saldo_de($1) s`, [id])).rows[0]!.s;

type Codigo = {
  canje_id: string;
  codigo: string;
  expira_en: string;
  saldo_antes: number;
  saldo_despues: number;
};

const generar = (persona: string, premio: string) =>
  db.como(persona, async () => {
    const r = await db.query<{ r: Codigo }>(`select public.generar_codigo_canje($1) r`, [premio]);
    return r.rows[0]!.r;
  });

const validar = (cajero: string, comercioId: string, codigo: string) =>
  db.como(cajero, async () => {
    const r = await db.query<{ r: { valido: boolean; premio?: string } }>(
      `select public.validar_canje($1, $2) r`,
      [comercioId, codigo],
    );
    return r.rows[0]!.r;
  });

beforeEach(async () => {
  db = await crearDb();
  comercio = await crearComercio('Café de Prueba', PLAZA.lat, PLAZA.lng);
  otroComercio = await crearComercio('Otro Café', PLAZA.lat + 0.01, PLAZA.lng);
  cafe = await crearPremio(comercio, 'Café cortado', 10, 5);
  torta = await crearPremio(comercio, 'Trozo de torta', 20, 5);
  await personaConSaldo(PERSONA, 50);
  for (const [id, c, rol] of [
    [CAJERO, comercio, 'cajero'],
    [DUENO, comercio, 'dueno'],
    [CAJERO_AJENO, otroComercio, 'cajero'],
  ] as const) {
    await db.crearUsuario(id);
    await db.query(
      `insert into public.usuarios_comercio (comercio_id, user_id, rol, correo) values ($1, $2, $3, 'local@ejemplo.cl')`,
      [c, id, rol],
    );
  }
});

describe('generar_codigo_canje', () => {
  it('genera un código de 4 dígitos que vive 3 minutos y no descuenta nada', async () => {
    const c = await generar(PERSONA, cafe);
    expect(c.codigo).toMatch(/^\d{4}$/);
    const segundos = (new Date(c.expira_en).getTime() - Date.now()) / 1000;
    expect(segundos).toBeGreaterThan(170);
    expect(segundos).toBeLessThanOrEqual(181);
    expect(c).toMatchObject({ saldo_antes: 50, saldo_despues: 40 });
    expect(await saldo(PERSONA)).toBe(50);
  });

  it('pedir de nuevo el mismo premio devuelve el mismo código', async () => {
    const a = await generar(PERSONA, cafe);
    const b = await generar(PERSONA, cafe);
    expect(b.canje_id).toBe(a.canje_id);
  });

  it('con un código activo no se puede pedir otro premio', async () => {
    await generar(PERSONA, cafe);
    expect(await codigoDeError(generar(PERSONA, torta))).toBe('AP010');
  });

  it('los códigos activos de un comercio son únicos', async () => {
    const premio = await crearPremio(comercio, 'Agua', 1, 100);
    const codigos = new Set<string>();
    for (let i = 0; i < 25; i++) {
      const id = `00000000-0000-0000-0000-${String(i).padStart(12, '0')}`;
      await personaConSaldo(id, 5);
      codigos.add((await generar(id, premio)).codigo);
    }
    expect(codigos.size).toBe(25);
  });
});

describe('requisitos para canjear', () => {
  it('saldo insuficiente', async () => {
    const caro = await crearPremio(comercio, 'Almuerzo', 100, 5);
    expect(await codigoDeError(generar(PERSONA, caro))).toBe('AP013');
  });

  it('celular sin verificar (entró con Apple o Google)', async () => {
    await db.crearUsuario(OTRA);
    await db.como(OTRA, () =>
      db.query(`select public.completar_onboarding('Otra', '1990-01-01', 'Ñuñoa')`),
    );
    await db.query(
      `insert into public.movimientos_patas (perfil_id, tipo, cantidad, motivo) values ($1, 'ajuste', 50, 'x')`,
      [OTRA],
    );
    expect(await codigoDeError(generar(OTRA, cafe))).toBe('AP016');
  });

  it('local cerrado', async () => {
    const cerrado = await crearComercio('Cerrado', PLAZA.lat, PLAZA.lng, '{}');
    const premio = await crearPremio(cerrado, 'Café', 5, 5);
    expect(await codigoDeError(generar(PERSONA, premio))).toBe('AP014');
  });

  it('premio inactivo o comercio no aprobado', async () => {
    await db.query(`update public.premios set activo = false where id = $1`, [cafe]);
    expect(await codigoDeError(generar(PERSONA, cafe))).toBe('AP011');
    await db.query(`update public.comercios set estado = 'pausado' where id = $1`, [comercio]);
    expect(await codigoDeError(generar(PERSONA, torta))).toBe('AP011');
  });

  it('sin cupo: el cupo diario cuenta los códigos activos y los validados', async () => {
    const unico = await crearPremio(comercio, 'Edición limitada', 5, 1);
    await personaConSaldo(OTRA, 50);
    await generar(PERSONA, unico);
    expect(await codigoDeError(generar(OTRA, unico))).toBe('AP012');
  });

  it('cancelar libera el cupo', async () => {
    const unico = await crearPremio(comercio, 'Edición limitada', 5, 1);
    await personaConSaldo(OTRA, 50);
    const c = await generar(PERSONA, unico);
    await db.como(PERSONA, () => db.query(`select public.cancelar_canje($1)`, [c.canje_id]));
    expect((await generar(OTRA, unico)).codigo).toMatch(/^\d{4}$/);
  });

  it('un código vencido libera el cupo', async () => {
    const unico = await crearPremio(comercio, 'Edición limitada', 5, 1);
    await personaConSaldo(OTRA, 50);
    const c = await generar(PERSONA, unico);
    await db.query(
      `update public.canjes set expira_en = now() - interval '1 second' where id = $1`,
      [c.canje_id],
    );
    expect((await generar(OTRA, unico)).codigo).toMatch(/^\d{4}$/);
  });

  it('1 canje cada 15 días por persona y comercio', async () => {
    const c = await generar(PERSONA, cafe);
    await validar(CAJERO, comercio, c.codigo);
    expect(await codigoDeError(generar(PERSONA, torta))).toBe('AP015');

    // En otro comercio sí puede.
    const premioOtro = await crearPremio(otroComercio, 'Té', 5, 5);
    expect((await generar(PERSONA, premioOtro)).codigo).toMatch(/^\d{4}$/);
  });

  it('después de 15 días puede volver a canjear en el mismo comercio', async () => {
    const c = await generar(PERSONA, cafe);
    await validar(CAJERO, comercio, c.codigo);
    await db.query(`update public.canjes set validado_en = now() - interval '15 days 1 minute'`);
    expect((await generar(PERSONA, torta)).codigo).toMatch(/^\d{4}$/);
  });

  it('dos cuentas en el mismo teléfono quedan bloqueadas para canjear', async () => {
    await personaConSaldo(OTRA, 50);
    await db.como(PERSONA, () =>
      db.query(`select public.registrar_dispositivo('ios:mismo-telefono')`),
    );
    await db.como(OTRA, () =>
      db.query(`select public.registrar_dispositivo('ios:mismo-telefono')`),
    );
    expect(await codigoDeError(generar(PERSONA, cafe))).toBe('AP017');
    expect(await codigoDeError(generar(OTRA, cafe))).toBe('AP017');
  });

  it('una cuenta en revisión no puede canjear', async () => {
    await db.query(`update public.perfiles set estado = 'en_revision' where id = $1`, [PERSONA]);
    expect(await codigoDeError(generar(PERSONA, cafe))).toBe('AP003');
  });
});

describe('validar_canje', () => {
  it('valida, descuenta el precio una sola vez y responde qué entregar', async () => {
    const c = await generar(PERSONA, cafe);
    const r = await validar(CAJERO, comercio, c.codigo);
    expect(r).toMatchObject({ valido: true, premio: 'Café cortado' });
    expect(await saldo(PERSONA)).toBe(40);

    // Reingresar el mismo código no descuenta de nuevo.
    expect(await validar(CAJERO, comercio, c.codigo)).toEqual({ valido: false });
    expect(await saldo(PERSONA)).toBe(40);

    const estado = await db.query(`select estado, validado_por from public.canjes where id = $1`, [
      c.canje_id,
    ]);
    expect(estado.rows[0]).toEqual({ estado: 'validado', validado_por: CAJERO });
  });

  it('el dueño también puede validar', async () => {
    const c = await generar(PERSONA, cafe);
    expect((await validar(DUENO, comercio, c.codigo)).valido).toBe(true);
  });

  it('un código incorrecto se rechaza y no descuenta nada', async () => {
    const c = await generar(PERSONA, cafe);
    const otro = c.codigo === '0000' ? '0001' : '0000';
    expect(await validar(CAJERO, comercio, otro)).toEqual({ valido: false });
    expect(await validar(CAJERO, comercio, 'abcd')).toEqual({ valido: false });
    expect(await saldo(PERSONA)).toBe(50);
  });

  it('un código vencido se rechaza, queda vencido y no descuenta nada', async () => {
    const c = await generar(PERSONA, cafe);
    await db.query(
      `update public.canjes set expira_en = now() - interval '1 second' where id = $1`,
      [c.canje_id],
    );
    expect(await validar(CAJERO, comercio, c.codigo)).toEqual({ valido: false });
    const r = await db.query(`select estado from public.canjes where id = $1`, [c.canje_id]);
    expect(r.rows[0]).toEqual({ estado: 'vencido' });
    expect(await saldo(PERSONA)).toBe(50);
  });

  it('el historial no muestra códigos pendientes vencidos', async () => {
    const c = await generar(PERSONA, cafe);
    const historial = () =>
      db.como(PERSONA, async () => {
        const r = await db.query<{ h: { id: string; estado: string }[] }>(
          `select public.historial_canjes() h`,
        );
        return r.rows[0]!.h;
      });
    expect((await historial()).map((x) => x.estado)).toEqual(['pendiente']);
    await db.query(
      `update public.canjes set expira_en = now() - interval '1 second' where id = $1`,
      [c.canje_id],
    );
    expect(await historial()).toEqual([]);
  });

  it('un código cancelado no se puede validar', async () => {
    const c = await generar(PERSONA, cafe);
    await db.como(PERSONA, () => db.query(`select public.cancelar_canje($1)`, [c.canje_id]));
    expect(await validar(CAJERO, comercio, c.codigo)).toEqual({ valido: false });
    expect(await saldo(PERSONA)).toBe(50);
  });

  it('el código de un comercio no sirve en otro', async () => {
    const c = await generar(PERSONA, cafe);
    expect(await validar(CAJERO_AJENO, otroComercio, c.codigo)).toEqual({ valido: false });
  });

  it('un cajero no puede validar en un comercio que no es el suyo', async () => {
    const c = await generar(PERSONA, cafe);
    expect(await codigoDeError(validar(CAJERO_AJENO, comercio, c.codigo))).toBe('AP018');
    expect(await codigoDeError(validar(PERSONA, comercio, c.codigo))).toBe('AP018');
  });

  it('si el saldo ya no alcanza al validar, se rechaza sin descontar', async () => {
    const c = await generar(PERSONA, cafe);
    await db.query(
      `insert into public.movimientos_patas (perfil_id, tipo, cantidad, motivo) values ($1, 'ajuste', -45, 'Prueba')`,
      [PERSONA],
    );
    expect(await validar(CAJERO, comercio, c.codigo)).toMatchObject({
      valido: false,
      motivo: 'saldo_insuficiente',
    });
    expect(await saldo(PERSONA)).toBe(5);
  });
});

describe('ficha_comercio', () => {
  it('muestra los premios con cupo restante y el motivo si no se puede canjear', async () => {
    await crearPremio(comercio, 'Almuerzo', 100, 3);
    const r = await db.como(PERSONA, () =>
      db.query<{
        r: {
          saldo: number;
          abierto: boolean;
          premios: { titulo: string; cupo_restante: number; motivo_no_canjeable: string | null }[];
        };
      }>(`select public.ficha_comercio($1) r`, [comercio]),
    );
    const ficha = r.rows[0]!.r;
    expect(ficha).toMatchObject({ saldo: 50, abierto: true });
    expect(ficha.premios.map((p) => [p.titulo, p.cupo_restante, p.motivo_no_canjeable])).toEqual([
      ['Café cortado', 5, null],
      ['Trozo de torta', 5, null],
      ['Almuerzo', 3, 'saldo_insuficiente'],
    ]);
  });
});

describe('comercio_abierto', () => {
  const abierto = async (horario: object, isoChile: string) =>
    (
      await db.query<{ a: boolean }>(
        `select public.comercio_abierto($1::jsonb, ($2::timestamp at time zone 'America/Santiago')) a`,
        [JSON.stringify(horario), isoChile],
      )
    ).rows[0]!.a;

  it('respeta los tramos del día (hora de Chile)', async () => {
    // 2027-01-18 es lunes
    const h = {
      lun: [
        { abre: '08:00', cierra: '13:00' },
        { abre: '15:00', cierra: '20:00' },
      ],
    };
    expect(await abierto(h, '2027-01-18 07:59')).toBe(false);
    expect(await abierto(h, '2027-01-18 08:00')).toBe(true);
    expect(await abierto(h, '2027-01-18 14:00')).toBe(false);
    expect(await abierto(h, '2027-01-18 19:59')).toBe(true);
    expect(await abierto(h, '2027-01-18 20:00')).toBe(false);
    expect(await abierto(h, '2027-01-19 10:00')).toBe(false);
  });

  it('maneja horarios que cruzan la medianoche', async () => {
    const h = { vie: [{ abre: '20:00', cierra: '02:00' }] };
    // 2027-01-22 es viernes
    expect(await abierto(h, '2027-01-22 23:00')).toBe(true);
    expect(await abierto(h, '2027-01-23 01:30')).toBe(true);
    expect(await abierto(h, '2027-01-23 02:30')).toBe(false);
  });
});

describe('búsqueda', () => {
  it('comercios_cercanos ordena por distancia y respeta el radio y la categoría', async () => {
    await crearComercio('Lejano', PLAZA.lat - 0.2, PLAZA.lng);
    await crearComercio('Spa', PLAZA.lat + 0.002, PLAZA.lng, SIEMPRE_ABIERTO, 'bienestar');
    const cercanos = await db.como(PERSONA, () =>
      db.query<{ nombre: string; distancia_m: number; precio_desde: number | null }>(
        `select nombre, distancia_m, precio_desde from public.comercios_cercanos($1, $2, 5000)`,
        [PLAZA.lat, PLAZA.lng],
      ),
    );
    expect(cercanos.rows.map((c) => c.nombre)).toEqual(['Café de Prueba', 'Spa', 'Otro Café']);
    expect(cercanos.rows[0]).toMatchObject({ distancia_m: 0, precio_desde: 10 });
    expect(cercanos.rows[2]!.distancia_m).toBeGreaterThan(1050);
    expect(cercanos.rows[2]!.distancia_m).toBeLessThan(1170);

    const spas = await db.como(PERSONA, () =>
      db.query<{ nombre: string }>(
        `select nombre from public.comercios_cercanos($1, $2, 5000, 'bienestar')`,
        [PLAZA.lat, PLAZA.lng],
      ),
    );
    expect(spas.rows.map((c) => c.nombre)).toEqual(['Spa']);
  });

  it('no muestra comercios pendientes o pausados', async () => {
    await db.query(`update public.comercios set estado = 'pendiente' where id = $1`, [
      otroComercio,
    ]);
    const r = await db.como(PERSONA, () =>
      db.query<{ nombre: string }>(`select nombre from public.comercios_por_comuna('Ñuñoa')`),
    );
    expect(r.rows.map((c) => c.nombre)).toEqual(['Café de Prueba']);
  });
});

describe('RLS de comercios y canjes', () => {
  it('la persona no puede crear ni validar canjes escribiendo directo', async () => {
    const r = await db.como(PERSONA, () =>
      codigoDeError(
        db.query(
          `insert into public.canjes (perfil_id, premio_id, comercio_id, codigo, precio_patas, fecha, expira_en)
           values ($1, $2, $3, '1234', 1, current_date, now())`,
          [PERSONA, cafe, comercio],
        ),
      ),
    );
    expect(r).toBe('42501');
  });

  it('cada persona ve solo sus canjes; el comercio ve los suyos', async () => {
    await personaConSaldo(OTRA, 50);
    await generar(PERSONA, cafe);
    const propios = await db.como(OTRA, () => db.query(`select id from public.canjes`));
    expect(propios.rows).toHaveLength(0);
    const delComercio = await db.como(CAJERO, () => db.query(`select id from public.canjes`));
    expect(delComercio.rows).toHaveLength(1);
    const ajeno = await db.como(CAJERO_AJENO, () => db.query(`select id from public.canjes`));
    expect(ajeno.rows).toHaveLength(0);
  });

  it('el dueño crea premios solo en su comercio y por función; el cajero no', async () => {
    const crear = (quien: string, c: string) =>
      db.como(quien, () =>
        codigoDeError(
          db.query(`select public.guardar_premio($1, null, 'Nuevo', '', 5, 5, true)`, [c]),
        ),
      );
    expect(await crear(DUENO, comercio)).toBeNull();
    expect(await crear(DUENO, otroComercio)).toBe('AP018');
    expect(await crear(CAJERO, comercio)).toBe('AP018');
    const directo = await db.como(DUENO, () =>
      codigoDeError(
        db.query(
          `insert into public.premios (comercio_id, titulo, precio_patas, cupo_diario) values ($1, 'Nuevo', 5, 5)`,
          [comercio],
        ),
      ),
    );
    expect(directo).toBe('42501');
  });
});
