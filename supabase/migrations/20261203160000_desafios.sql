-- Hito 3: desafíos. Uno activo a la vez, meta colectiva de pasos, premio para quien aporte
-- el mínimo definido. El aporte de cada persona son sus pasos (no sospechosos) entre las
-- fechas del desafío; se calcula en vivo y se congela en participaciones al cerrar.
--
-- requiere_meta: si es true (por defecto), el premio exige además que se cumpla la meta
-- colectiva. Pendiente de confirmar con el cliente (ver docs/entregas).

create type public.estado_desafio as enum ('borrador', 'activo', 'cerrado');

create table public.desafios (
  id uuid primary key default gen_random_uuid(),
  marca text not null,
  titulo text not null check (length(trim(titulo)) between 2 and 80),
  descripcion text not null default '',
  meta_pasos bigint not null check (meta_pasos > 0),
  aporte_minimo integer not null check (aporte_minimo > 0),
  inicio date not null,
  fin date not null,
  premio text not null,
  requiere_meta boolean not null default true,
  estado public.estado_desafio not null default 'borrador',
  creado_en timestamptz not null default now(),
  constraint fechas_validas check (fin >= inicio)
);

-- Un solo desafío activo a la vez.
create unique index desafios_un_activo_idx on public.desafios ((true)) where estado = 'activo';

create table public.participaciones (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  desafio_id uuid not null references public.desafios (id) on delete cascade,
  pasos_aportados bigint not null default 0,
  premio_ganado boolean not null default false,
  creado_en timestamptz not null default now(),
  unique (perfil_id, desafio_id)
);

create index pasos_diarios_fecha_idx on public.pasos_diarios (fecha) where not sospechoso;

alter table public.desafios enable row level security;
alter table public.participaciones enable row level security;
revoke all on public.desafios, public.participaciones from anon, authenticated;
grant select on public.desafios, public.participaciones to authenticated;

create policy "desafios visibles" on public.desafios
  for select to authenticated using (estado in ('activo', 'cerrado'));

create policy "participaciones propias" on public.participaciones
  for select to authenticated using (perfil_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Desafío activo (para la app)
-- ---------------------------------------------------------------------------

create function public.desafio_activo()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
  v_desafio public.desafios;
  v_hasta date;
  v_colectivo bigint;
  v_propio bigint;
begin
  select * into v_desafio from public.desafios where estado = 'activo';
  if not found then
    return null;
  end if;

  v_hasta := least(v_desafio.fin, public.hoy_chile());

  select coalesce(sum(pasos), 0) into v_colectivo
  from public.pasos_diarios
  where fecha between v_desafio.inicio and v_hasta and not sospechoso;

  select coalesce(sum(pasos), 0) into v_propio
  from public.pasos_diarios
  where perfil_id = v_perfil.id and fecha between v_desafio.inicio and v_hasta and not sospechoso;

  return jsonb_build_object(
    'id', v_desafio.id,
    'marca', v_desafio.marca,
    'titulo', v_desafio.titulo,
    'descripcion', v_desafio.descripcion,
    'premio', v_desafio.premio,
    'inicio', v_desafio.inicio,
    'fin', v_desafio.fin,
    'meta_pasos', v_desafio.meta_pasos,
    'aporte_minimo', v_desafio.aporte_minimo,
    'requiere_meta', v_desafio.requiere_meta,
    'progreso_colectivo', v_colectivo,
    'aporte_propio', v_propio,
    'ranking_comunas', coalesce((
      select jsonb_agg(jsonb_build_object('comuna', comuna, 'pasos', pasos) order by pasos desc)
      from (
        select pf.comuna, sum(pd.pasos)::bigint as pasos
        from public.pasos_diarios pd
        join public.perfiles pf on pf.id = pd.perfil_id
        where pd.fecha between v_desafio.inicio and v_hasta and not pd.sospechoso
          and pf.comuna is not null
        group by pf.comuna
        order by pasos desc
        limit 10
      ) r
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Cierre de desafíos
-- ---------------------------------------------------------------------------

-- Congela los aportes, marca quién ganó el premio y cierra el desafío. Idempotente.
create function public.cerrar_desafio(p_desafio_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_desafio public.desafios;
  v_colectivo bigint;
  v_meta_cumplida boolean;
  v_ganadores integer;
begin
  select * into v_desafio from public.desafios where id = p_desafio_id for update;
  if not found or v_desafio.estado = 'cerrado' then
    return jsonb_build_object('cerrado', false);
  end if;

  select coalesce(sum(pasos), 0) into v_colectivo
  from public.pasos_diarios
  where fecha between v_desafio.inicio and v_desafio.fin and not sospechoso;

  v_meta_cumplida := v_colectivo >= v_desafio.meta_pasos;

  insert into public.participaciones (perfil_id, desafio_id, pasos_aportados, premio_ganado)
  select pd.perfil_id, v_desafio.id, sum(pd.pasos),
         sum(pd.pasos) >= v_desafio.aporte_minimo and (v_meta_cumplida or not v_desafio.requiere_meta)
  from public.pasos_diarios pd
  where pd.fecha between v_desafio.inicio and v_desafio.fin and not pd.sospechoso
  group by pd.perfil_id
  on conflict (perfil_id, desafio_id) do update
    set pasos_aportados = excluded.pasos_aportados, premio_ganado = excluded.premio_ganado;

  select count(*) into v_ganadores
  from public.participaciones where desafio_id = v_desafio.id and premio_ganado;

  update public.desafios set estado = 'cerrado' where id = v_desafio.id;

  return jsonb_build_object(
    'cerrado', true,
    'progreso_colectivo', v_colectivo,
    'meta_cumplida', v_meta_cumplida,
    'ganadores', v_ganadores
  );
end;
$$;

-- El cierre diario cierra los desafíos cuya fecha de fin ya pasó. Como los pasos se pueden
-- sincronizar hasta dias_atras_pasos días tarde, se espera ese margen antes de cerrar.
create function public.cerrar_desafios_vencidos(p_hoy date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoy date := coalesce(p_hoy, public.hoy_chile());
  v_id uuid;
  v_n integer := 0;
begin
  for v_id in
    select id from public.desafios
    where estado = 'activo' and fin + public.parametro_int('dias_atras_pasos') < v_hoy
  loop
    perform public.cerrar_desafio(v_id);
    v_n := v_n + 1;
  end loop;
  return v_n;
end;
$$;

-- Resultado del último desafío cerrado para la persona (para avisarle si ganó).
create function public.mi_ultimo_desafio()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'titulo', d.titulo, 'marca', d.marca, 'premio', d.premio, 'fin', d.fin,
    'pasos_aportados', coalesce(p.pasos_aportados, 0),
    'premio_ganado', coalesce(p.premio_ganado, false)
  )
  from public.desafios d
  left join public.participaciones p
    on p.desafio_id = d.id and p.perfil_id = (public.perfil_actual()).id
  where d.estado = 'cerrado'
  order by d.fin desc
  limit 1
$$;

revoke execute on function
  public.desafio_activo(),
  public.cerrar_desafio(uuid),
  public.cerrar_desafios_vencidos(date),
  public.mi_ultimo_desafio()
from public, anon, authenticated;

grant execute on function public.desafio_activo(), public.mi_ultimo_desafio() to authenticated;
