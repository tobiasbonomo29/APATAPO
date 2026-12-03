-- Hito 3: cierre diario (vencimientos FIFO, bono de racha, códigos vencidos, alertas de
-- fraude) e historial de Patas y canjes para Perfil.
--
-- Reglas:
--   * Una Pata ganada el día D vence al empezar el día vence_el (= D + vencimiento_dias).
--   * Los débitos (gastadas, vencidas, ajustes negativos) consumen primero los lotes que
--     vencen antes (FIFO). Los ajustes positivos sin vencimiento se consumen al final.
--   * Bono de racha: al completar cada bloque de racha_dias días seguidos con al menos
--     racha_pasos_minimos pasos (día 7, 14, 21...). Los días sospechosos no cuentan.
--   * Todo es idempotente: correr el cierre varias veces no duplica nada.

-- ---------------------------------------------------------------------------
-- Parámetros
-- ---------------------------------------------------------------------------

insert into public.parametros (clave, valor, descripcion, publico) values
  ('canjes_dia_comercio_alerta', '60',
    'Canjes validados en un día por un comercio a partir de los cuales se alerta al admin.', false);

-- ---------------------------------------------------------------------------
-- Alertas de fraude
-- ---------------------------------------------------------------------------

create type public.tipo_alerta as enum (
  'pasos_dia_sospechoso', 'dispositivo_compartido', 'volumen_canjes_comercio'
);
create type public.estado_alerta as enum ('abierta', 'revisada');

create table public.alertas_fraude (
  id uuid primary key default gen_random_uuid(),
  tipo public.tipo_alerta not null,
  perfil_id uuid references public.perfiles (id) on delete cascade,
  comercio_id uuid references public.comercios (id) on delete cascade,
  -- Evita duplicar la misma alerta (p. ej. "pasos sospechosos de X el día D").
  clave text not null unique,
  detalle jsonb not null default '{}'::jsonb,
  estado public.estado_alerta not null default 'abierta',
  revisada_por uuid references auth.users (id) on delete set null,
  revisada_en timestamptz,
  creado_en timestamptz not null default now(),
  constraint alerta_con_sujeto check (perfil_id is not null or comercio_id is not null)
);

alter table public.alertas_fraude enable row level security;
revoke all on public.alertas_fraude from anon, authenticated;
-- Sin políticas: solo el backoffice (service role / funciones de admin) las ve.

-- ---------------------------------------------------------------------------
-- Lotes de Patas (FIFO)
-- ---------------------------------------------------------------------------

-- Lo que queda de cada lote de Patas positivas, después de aplicar todos los débitos en
-- orden de vencimiento.
create function public.lotes_patas(p_perfil_id uuid)
returns table (movimiento_id uuid, vence_el date, cantidad integer, restante integer)
language sql
stable
set search_path = ''
as $$
  with lotes as (
    select m.id, m.vence_el, m.cantidad,
           sum(m.cantidad) over (
             order by m.vence_el nulls last, m.creado_en, m.id
             rows between unbounded preceding and current row
           ) as acumulado
    from public.movimientos_patas m
    where m.perfil_id = p_perfil_id and m.cantidad > 0
  ),
  debitos as (
    select coalesce(-sum(cantidad), 0)::integer as total
    from public.movimientos_patas
    where perfil_id = p_perfil_id and cantidad < 0
  )
  select l.id, l.vence_el, l.cantidad,
         greatest(least(l.cantidad, l.acumulado - d.total), 0)::integer
  from lotes l, debitos d
$$;

-- Registra como vencidas las Patas de lotes con vence_el <= p_hoy que no se gastaron.
create function public.vencer_patas(p_perfil_id uuid, p_hoy date)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_vencen integer;
begin
  -- Serializa con canjes y sincronizaciones de la misma persona.
  perform 1 from public.perfiles where id = p_perfil_id for update;

  select coalesce(sum(restante), 0) into v_vencen
  from public.lotes_patas(p_perfil_id)
  where vence_el is not null and vence_el <= p_hoy;

  if v_vencen > 0 then
    insert into public.movimientos_patas (perfil_id, tipo, cantidad, motivo)
    values (p_perfil_id, 'vencida', -v_vencen, 'Vencimiento automático');
  end if;
  return v_vencen;
end;
$$;

-- ---------------------------------------------------------------------------
-- Racha
-- ---------------------------------------------------------------------------

-- Otorga los bonos de racha pendientes de días ya cerrados (antes de p_hoy).
create function public.otorgar_bonos_racha(p_perfil_id uuid, p_hoy date)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_dias integer := public.parametro_int('racha_dias');
  v_minimo integer := public.parametro_int('racha_pasos_minimos');
  v_bono integer := public.parametro_int('racha_bono_patas');
  v_vencimiento integer := public.parametro_int('vencimiento_dias');
  v_otorgados integer := 0;
  v_dia record;
begin
  for v_dia in
    with validos as (
      select id, fecha,
             fecha - (row_number() over (order by fecha))::integer as grupo
      from public.pasos_diarios
      where perfil_id = p_perfil_id
        and pasos >= v_minimo
        and not sospechoso
        and fecha < p_hoy
    ),
    posiciones as (
      select id, fecha, row_number() over (partition by grupo order by fecha) as posicion
      from validos
    )
    select p.id, p.fecha
    from posiciones p
    where p.posicion % v_dias = 0
      and p.fecha >= p_hoy - 31
      and not exists (
        select 1 from public.movimientos_patas m
        where m.perfil_id = p_perfil_id and m.tipo = 'bono_racha' and m.referencia_id = p.id
      )
  loop
    insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, referencia_id, vence_el)
    values (p_perfil_id, 'bono_racha', v_bono, 'pasos', v_dia.id, v_dia.fecha + v_vencimiento);
    v_otorgados := v_otorgados + 1;
  end loop;
  return v_otorgados;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cierre diario
-- ---------------------------------------------------------------------------

create function public.cierre_diario(p_hoy date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoy date := coalesce(p_hoy, public.hoy_chile());
  v_ayer date := v_hoy - 1;
  v_perfil record;
  v_vencidas integer := 0;
  v_bonos integer := 0;
  v_alertas integer := 0;
  v_n integer;
begin
  -- 1. Códigos de canje vencidos (libera cupos reservados).
  perform public.vencer_codigos();

  -- 2. Vencimientos y bonos de racha, persona por persona.
  for v_perfil in
    select distinct perfil_id as id from public.movimientos_patas
    union
    select distinct perfil_id from public.pasos_diarios where fecha >= v_hoy - 31
  loop
    v_bonos := v_bonos + public.otorgar_bonos_racha(v_perfil.id, v_hoy);
    v_vencidas := v_vencidas + public.vencer_patas(v_perfil.id, v_hoy);
  end loop;

  -- 3. Alertas de fraude.
  insert into public.alertas_fraude (tipo, perfil_id, clave, detalle)
  select 'pasos_dia_sospechoso', p.perfil_id, 'pasos:' || p.perfil_id || ':' || p.fecha,
         jsonb_build_object('fecha', p.fecha, 'pasos', p.pasos, 'fuente', p.fuente)
  from public.pasos_diarios p
  where p.sospechoso and p.fecha >= v_ayer - 7
  on conflict (clave) do nothing;
  get diagnostics v_n = row_count;
  v_alertas := v_alertas + v_n;

  insert into public.alertas_fraude (tipo, perfil_id, clave, detalle)
  select 'dispositivo_compartido', p.id, 'dispositivo:' || p.device_id || ':' || p.id,
         jsonb_build_object('device_id', p.device_id,
           'otras_cuentas', (select count(*) from public.perfiles o
                             where o.device_id = p.device_id and o.id <> p.id))
  from public.perfiles p
  where p.device_id is not null
    and exists (select 1 from public.perfiles o where o.device_id = p.device_id and o.id <> p.id)
  on conflict (clave) do nothing;
  get diagnostics v_n = row_count;
  v_alertas := v_alertas + v_n;

  insert into public.alertas_fraude (tipo, comercio_id, clave, detalle)
  select 'volumen_canjes_comercio', c.comercio_id, 'canjes:' || c.comercio_id || ':' || v_ayer,
         jsonb_build_object('fecha', v_ayer, 'canjes', c.n)
  from (
    select comercio_id, count(*) as n
    from public.canjes
    where estado = 'validado'
      and (validado_en at time zone 'America/Santiago')::date = v_ayer
    group by comercio_id
  ) c
  where c.n >= public.parametro_int('canjes_dia_comercio_alerta')
  on conflict (clave) do nothing;
  get diagnostics v_n = row_count;
  v_alertas := v_alertas + v_n;

  return jsonb_build_object(
    'hoy', v_hoy, 'patas_vencidas', v_vencidas, 'bonos_racha', v_bonos, 'alertas', v_alertas
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Historial para Perfil
-- ---------------------------------------------------------------------------

create function public.historial_patas()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
  v_hoy date := public.hoy_chile();
begin
  return jsonb_build_object(
    'saldo', public.saldo_de(v_perfil.id),
    'ganadas', coalesce((select sum(cantidad) from public.movimientos_patas
                         where perfil_id = v_perfil.id and tipo in ('ganada', 'bono_racha')), 0),
    'gastadas', coalesce((select -sum(cantidad) from public.movimientos_patas
                          where perfil_id = v_perfil.id and tipo = 'gastada'), 0),
    'vencidas', coalesce((select -sum(cantidad) from public.movimientos_patas
                          where perfil_id = v_perfil.id and tipo = 'vencida'), 0),
    'por_vencer', coalesce((
      select jsonb_agg(jsonb_build_object('vence_el', vence_el, 'cantidad', cantidad) order by vence_el)
      from (
        select vence_el, sum(restante)::integer as cantidad
        from public.lotes_patas(v_perfil.id)
        where restante > 0 and vence_el is not null and vence_el > v_hoy and vence_el <= v_hoy + 30
        group by vence_el
      ) x
    ), '[]'::jsonb),
    'movimientos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', m.id,
               'tipo', m.tipo,
               'cantidad', m.cantidad,
               'creado_en', m.creado_en,
               'detalle', case
                 when m.origen = 'canje' then
                   (select pr.titulo || ' · ' || co.nombre
                    from public.canjes c
                    join public.premios pr on pr.id = c.premio_id
                    join public.comercios co on co.id = c.comercio_id
                    where c.id = m.referencia_id)
                 when m.origen = 'pasos' and m.tipo = 'ganada' then
                   (select to_char(pd.fecha, 'DD-MM-YYYY') from public.pasos_diarios pd where pd.id = m.referencia_id)
                 else m.motivo
               end
             ) order by m.creado_en desc)
      from (
        select * from public.movimientos_patas
        where perfil_id = v_perfil.id
        order by creado_en desc
        limit 100
      ) m
    ), '[]'::jsonb)
  );
end;
$$;

create function public.historial_canjes()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id,
           'premio', pr.titulo,
           'comercio', co.nombre,
           'comercio_id', co.id,
           'precio_patas', c.precio_patas,
           'estado', c.estado,
           'creado_en', c.creado_en,
           'validado_en', c.validado_en
         ) order by c.creado_en desc), '[]'::jsonb)
  from (
    select * from public.canjes
    where perfil_id = (public.perfil_actual()).id and estado in ('validado', 'pendiente')
    order by creado_en desc
    limit 100
  ) c
  join public.premios pr on pr.id = c.premio_id
  join public.comercios co on co.id = c.comercio_id
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

revoke execute on function
  public.lotes_patas(uuid),
  public.vencer_patas(uuid, date),
  public.otorgar_bonos_racha(uuid, date),
  public.cierre_diario(date),
  public.historial_patas(),
  public.historial_canjes()
from public, anon, authenticated;

grant execute on function public.historial_patas(), public.historial_canjes() to authenticated;
