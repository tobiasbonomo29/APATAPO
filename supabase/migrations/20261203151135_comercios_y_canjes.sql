-- Hito 2: comercios, premios, usuarios de comercio y canjes.
--
-- Flujo: la persona elige un premio → generar_codigo_canje crea un código de 4 dígitos que
-- vive 3 minutos y reserva el cupo → el cajero lo ingresa → validar_canje descuenta las
-- Patas y marca el canje como validado (la app se entera por Realtime). Código inválido o
-- vencido: no se descuenta nada. Cancelar libera el cupo.
--
-- Errores de negocio nuevos:
--   AP010 canje_en_curso         AP014 local_cerrado          AP018 no_autorizado
--   AP011 premio_no_disponible   AP015 canje_reciente
--   AP012 sin_cupo               AP016 celular_no_verificado
--   AP013 saldo_insuficiente     AP017 dispositivo_compartido

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------------------
-- Parámetros
-- ---------------------------------------------------------------------------

insert into public.parametros (clave, valor, descripcion, publico) values
  ('frecuencia_canje_dias', '15', 'Días que deben pasar entre dos canjes de una persona en el mismo comercio.', true),
  ('codigo_vigencia_segundos', '180', 'Segundos de vida de un código de canje.', true);

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------

create type public.categoria_comercio as enum ('cafe', 'comida', 'bienestar', 'otro');
create type public.plan_comercio as enum ('gratis', 'basic', 'premium');
create type public.estado_comercio as enum ('pendiente', 'aprobado', 'pausado', 'rechazado');
create type public.rol_comercio as enum ('dueno', 'cajero');
create type public.estado_canje as enum ('pendiente', 'validado', 'vencido', 'cancelado');

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table public.comercios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) between 2 and 80),
  rut text not null,
  direccion text not null,
  comuna text not null,
  ubicacion extensions.geography(Point, 4326) not null,
  categoria public.categoria_comercio not null default 'otro',
  -- {"lun": [{"abre": "08:00", "cierra": "20:00"}], ..., "dom": []}
  -- Un tramo con cierra < abre cruza la medianoche.
  horario jsonb not null default '{}'::jsonb,
  fotos text[] not null default '{}',
  plan public.plan_comercio not null default 'gratis',
  estado public.estado_comercio not null default 'pendiente',
  creado_en timestamptz not null default now()
);

create index comercios_ubicacion_idx on public.comercios using gist (ubicacion);
create index comercios_comuna_idx on public.comercios (comuna) where estado = 'aprobado';

create table public.usuarios_comercio (
  id uuid primary key default gen_random_uuid(),
  comercio_id uuid not null references public.comercios (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rol public.rol_comercio not null,
  correo text not null,
  creado_en timestamptz not null default now(),
  unique (comercio_id, user_id)
);

create table public.premios (
  id uuid primary key default gen_random_uuid(),
  comercio_id uuid not null references public.comercios (id) on delete cascade,
  titulo text not null check (length(trim(titulo)) between 2 and 80),
  descripcion text not null default '',
  precio_patas integer not null check (precio_patas > 0),
  cupo_diario integer not null check (cupo_diario >= 0),
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

create index premios_comercio_idx on public.premios (comercio_id) where activo;

create table public.canjes (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  premio_id uuid not null references public.premios (id) on delete restrict,
  comercio_id uuid not null references public.comercios (id) on delete restrict,
  codigo text not null check (codigo ~ '^\d{4}$'),
  -- Precio al momento de generar el código: si el comercio lo cambia, no afecta este canje.
  precio_patas integer not null check (precio_patas > 0),
  -- Día de Chile en que se generó (para el cupo diario).
  fecha date not null,
  expira_en timestamptz not null,
  estado public.estado_canje not null default 'pendiente',
  validado_por uuid references auth.users (id) on delete set null,
  validado_en timestamptz,
  creado_en timestamptz not null default now(),
  constraint validado_completo check (
    (estado = 'validado') = (validado_en is not null)
  )
);

-- El código es único entre los canjes activos del comercio.
create unique index canjes_codigo_activo_idx on public.canjes (comercio_id, codigo)
  where estado = 'pendiente';
-- Una persona tiene a lo sumo un código activo.
create unique index canjes_un_activo_por_persona_idx on public.canjes (perfil_id)
  where estado = 'pendiente';
create index canjes_cupo_idx on public.canjes (premio_id, fecha);
create index canjes_frecuencia_idx on public.canjes (perfil_id, comercio_id, validado_en)
  where estado = 'validado';

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

-- ¿Está abierto el local en ese instante (hora de Chile)?
create function public.comercio_abierto(p_horario jsonb, p_instante timestamptz default now())
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  v_local timestamp := p_instante at time zone 'America/Santiago';
  v_hora time := v_local::time;
  v_dias text[] := array['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
  v_dow integer := extract(dow from v_local)::integer;
  v_tramo jsonb;
  v_abre time;
  v_cierra time;
begin
  for v_tramo in
    select * from jsonb_array_elements(coalesce(p_horario -> v_dias[v_dow + 1], '[]'::jsonb))
  loop
    v_abre := (v_tramo ->> 'abre')::time;
    v_cierra := (v_tramo ->> 'cierra')::time;
    if v_abre <= v_cierra and v_hora >= v_abre and v_hora < v_cierra then
      return true;
    end if;
    if v_abre > v_cierra and v_hora >= v_abre then
      return true;
    end if;
  end loop;

  -- Tramos de ayer que cruzan la medianoche (p. ej. 20:00 a 02:00).
  for v_tramo in
    select * from jsonb_array_elements(
      coalesce(p_horario -> v_dias[((v_dow + 6) % 7) + 1], '[]'::jsonb))
  loop
    v_abre := (v_tramo ->> 'abre')::time;
    v_cierra := (v_tramo ->> 'cierra')::time;
    if v_abre > v_cierra and v_hora < v_cierra then
      return true;
    end if;
  end loop;

  return false;
end;
$$;

create function public.saldo_de(p_perfil_id uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(cantidad), 0)::integer from public.movimientos_patas where perfil_id = p_perfil_id
$$;

-- Marca como vencidos los códigos pendientes cuyo plazo pasó. Se llama antes de cualquier
-- operación de canje (y lo hará también el cierre diario).
create function public.vencer_codigos(p_comercio_id uuid default null, p_perfil_id uuid default null)
returns void
language sql
set search_path = ''
as $$
  update public.canjes
  set estado = 'vencido'
  where estado = 'pendiente'
    and expira_en <= now()
    and (p_comercio_id is null or comercio_id = p_comercio_id)
    and (p_perfil_id is null or perfil_id = p_perfil_id)
$$;

create function public.cupo_usado(p_premio_id uuid, p_fecha date)
returns integer
language sql
stable
set search_path = ''
as $$
  select count(*)::integer
  from public.canjes
  where premio_id = p_premio_id
    and fecha = p_fecha
    and (estado = 'validado' or (estado = 'pendiente' and expira_en > now()))
$$;

-- Motivo por el que la persona no puede canjear el premio ahora, o null si puede.
-- Es la única fuente de verdad: la usan la ficha del comercio y generar_codigo_canje.
create function public.motivo_no_canjeable(p_perfil public.perfiles, p_premio_id uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  v_premio public.premios;
  v_comercio public.comercios;
begin
  select * into v_premio from public.premios where id = p_premio_id;
  if not found or not v_premio.activo then
    return 'premio_no_disponible';
  end if;

  select * into v_comercio from public.comercios where id = v_premio.comercio_id;
  if v_comercio.estado <> 'aprobado' then
    return 'premio_no_disponible';
  end if;

  if not p_perfil.celular_verificado then
    return 'celular_no_verificado';
  end if;

  if p_perfil.device_id is not null and exists (
    select 1 from public.perfiles
    where device_id = p_perfil.device_id and id <> p_perfil.id
  ) then
    return 'dispositivo_compartido';
  end if;

  if not public.comercio_abierto(v_comercio.horario) then
    return 'local_cerrado';
  end if;

  if exists (
    select 1 from public.canjes
    where perfil_id = p_perfil.id
      and comercio_id = v_comercio.id
      and estado = 'validado'
      and validado_en > now() - make_interval(days => public.parametro_int('frecuencia_canje_dias'))
  ) then
    return 'canje_reciente';
  end if;

  if public.cupo_usado(v_premio.id, public.hoy_chile()) >= v_premio.cupo_diario then
    return 'sin_cupo';
  end if;

  if public.saldo_de(p_perfil.id) < v_premio.precio_patas then
    return 'saldo_insuficiente';
  end if;

  return null;
end;
$$;

create function public.error_de_motivo(p_motivo text)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  raise exception '%', p_motivo using errcode = case p_motivo
    when 'premio_no_disponible' then 'AP011'
    when 'sin_cupo' then 'AP012'
    when 'saldo_insuficiente' then 'AP013'
    when 'local_cerrado' then 'AP014'
    when 'canje_reciente' then 'AP015'
    when 'celular_no_verificado' then 'AP016'
    when 'dispositivo_compartido' then 'AP017'
    else 'AP002'
  end;
end;
$$;

-- ---------------------------------------------------------------------------
-- Búsqueda de comercios
-- ---------------------------------------------------------------------------

create function public.comercios_cercanos(
  p_lat double precision,
  p_lng double precision,
  p_radio_m integer default 5000,
  p_categoria public.categoria_comercio default null
)
returns table (
  id uuid,
  nombre text,
  direccion text,
  comuna text,
  categoria public.categoria_comercio,
  lat double precision,
  lng double precision,
  distancia_m integer,
  precio_desde integer,
  abierto boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with punto as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g
  )
  select
    c.id, c.nombre, c.direccion, c.comuna, c.categoria,
    extensions.st_y(c.ubicacion::extensions.geometry),
    extensions.st_x(c.ubicacion::extensions.geometry),
    round(extensions.st_distance(c.ubicacion, punto.g))::integer,
    (select min(p.precio_patas) from public.premios p where p.comercio_id = c.id and p.activo),
    public.comercio_abierto(c.horario)
  from public.comercios c, punto
  where c.estado = 'aprobado'
    and (p_categoria is null or c.categoria = p_categoria)
    and extensions.st_dwithin(c.ubicacion, punto.g, least(greatest(p_radio_m, 100), 30000))
  order by extensions.st_distance(c.ubicacion, punto.g)
  limit 100
$$;

-- Sin permiso de ubicación: lista por comuna.
create function public.comercios_por_comuna(
  p_comuna text,
  p_categoria public.categoria_comercio default null
)
returns table (
  id uuid,
  nombre text,
  direccion text,
  comuna text,
  categoria public.categoria_comercio,
  lat double precision,
  lng double precision,
  distancia_m integer,
  precio_desde integer,
  abierto boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id, c.nombre, c.direccion, c.comuna, c.categoria,
    extensions.st_y(c.ubicacion::extensions.geometry),
    extensions.st_x(c.ubicacion::extensions.geometry),
    null::integer,
    (select min(p.precio_patas) from public.premios p where p.comercio_id = c.id and p.activo),
    public.comercio_abierto(c.horario)
  from public.comercios c
  where c.estado = 'aprobado'
    and c.comuna = p_comuna
    and (p_categoria is null or c.categoria = p_categoria)
  order by c.nombre
  limit 200
$$;

-- Ficha del comercio con sus premios y, para cada uno, si la persona puede canjearlo.
create function public.ficha_comercio(p_comercio_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
  v_comercio public.comercios;
  v_hoy date := public.hoy_chile();
begin
  select * into v_comercio from public.comercios where id = p_comercio_id and estado = 'aprobado';
  if not found then
    raise exception 'premio_no_disponible' using errcode = 'AP011';
  end if;

  return jsonb_build_object(
    'id', v_comercio.id,
    'nombre', v_comercio.nombre,
    'direccion', v_comercio.direccion,
    'comuna', v_comercio.comuna,
    'categoria', v_comercio.categoria,
    'horario', v_comercio.horario,
    'fotos', to_jsonb(v_comercio.fotos),
    'lat', extensions.st_y(v_comercio.ubicacion::extensions.geometry),
    'lng', extensions.st_x(v_comercio.ubicacion::extensions.geometry),
    'abierto', public.comercio_abierto(v_comercio.horario),
    'frecuencia_dias', public.parametro_int('frecuencia_canje_dias'),
    'saldo', public.saldo_de(v_perfil.id),
    'premios', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id,
               'titulo', p.titulo,
               'descripcion', p.descripcion,
               'precio_patas', p.precio_patas,
               'cupo_restante', greatest(p.cupo_diario - public.cupo_usado(p.id, v_hoy), 0),
               'motivo_no_canjeable', public.motivo_no_canjeable(v_perfil, p.id)
             ) order by p.precio_patas, p.titulo)
      from public.premios p
      where p.comercio_id = v_comercio.id and p.activo
    ), '[]'::jsonb)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Canje
-- ---------------------------------------------------------------------------

create function public.respuesta_canje(p_canje public.canjes)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'canje_id', p_canje.id,
    'codigo', p_canje.codigo,
    'expira_en', p_canje.expira_en,
    'estado', p_canje.estado,
    'premio', (select titulo from public.premios where id = p_canje.premio_id),
    'comercio', (select nombre from public.comercios where id = p_canje.comercio_id),
    'precio_patas', p_canje.precio_patas,
    'saldo_antes', public.saldo_de(p_canje.perfil_id),
    'saldo_despues', public.saldo_de(p_canje.perfil_id) - p_canje.precio_patas
  )
$$;

-- Genera (o devuelve, si ya existe) el código de canje de la persona para un premio.
create function public.generar_codigo_canje(p_premio_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
  v_premio public.premios;
  v_actual public.canjes;
  v_canje public.canjes;
  v_motivo text;
  v_intento integer := 0;
begin
  if v_perfil.estado <> 'activo' then
    raise exception 'cuenta_bloqueada' using errcode = 'AP003';
  end if;

  -- Serializa las operaciones de canje de esta persona.
  perform 1 from public.perfiles where id = v_perfil.id for update;
  perform public.vencer_codigos(p_perfil_id => v_perfil.id);

  select * into v_actual from public.canjes where perfil_id = v_perfil.id and estado = 'pendiente';
  if found then
    if v_actual.premio_id = p_premio_id then
      return public.respuesta_canje(v_actual);
    end if;
    raise exception 'canje_en_curso' using errcode = 'AP010';
  end if;

  -- Serializa por premio para que dos personas no tomen el último cupo a la vez.
  select * into v_premio from public.premios where id = p_premio_id for update;

  v_motivo := public.motivo_no_canjeable(v_perfil, p_premio_id);
  if v_motivo is not null then
    perform public.error_de_motivo(v_motivo);
  end if;

  perform public.vencer_codigos(p_comercio_id => v_premio.comercio_id);

  -- Código aleatorio de 4 dígitos, único entre los activos del comercio.
  loop
    v_intento := v_intento + 1;
    begin
      insert into public.canjes
        (perfil_id, premio_id, comercio_id, codigo, precio_patas, fecha, expira_en)
      values (
        v_perfil.id, v_premio.id, v_premio.comercio_id,
        lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 8))::bit(32)::bigint % 10000)::text, 4, '0'),
        v_premio.precio_patas,
        public.hoy_chile(),
        now() + make_interval(secs => public.parametro_int('codigo_vigencia_segundos'))
      )
      returning * into v_canje;
      exit;
    exception when unique_violation then
      if v_intento >= 20 then
        raise;
      end if;
    end;
  end loop;

  return public.respuesta_canje(v_canje);
end;
$$;

create function public.cancelar_canje(p_canje_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
begin
  -- Solo se cancela un canje propio y pendiente; si ya se validó, no hace nada.
  update public.canjes
  set estado = 'cancelado'
  where id = p_canje_id and perfil_id = v_perfil.id and estado = 'pendiente';
end;
$$;

-- El cajero (o el dueño) ingresa el código. Atómico e idempotente: un canje se valida una
-- sola vez y descuenta una sola vez; un código inválido o vencido no descuenta nada.
create function public.validar_canje(p_comercio_id uuid, p_codigo text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_canje public.canjes;
  v_invalido jsonb := jsonb_build_object('valido', false);
begin
  if not exists (
    select 1 from public.usuarios_comercio
    where comercio_id = p_comercio_id and user_id = auth.uid()
  ) then
    raise exception 'no_autorizado' using errcode = 'AP018';
  end if;

  if coalesce(p_codigo, '') !~ '^\d{4}$' then
    return v_invalido;
  end if;

  select * into v_canje
  from public.canjes
  where comercio_id = p_comercio_id and codigo = p_codigo and estado = 'pendiente'
  for update;

  if not found then
    return v_invalido;
  end if;

  if v_canje.expira_en <= now() then
    update public.canjes set estado = 'vencido' where id = v_canje.id;
    return v_invalido;
  end if;

  -- El saldo pudo cambiar desde que se generó el código (por ejemplo, por vencimientos).
  if public.saldo_de(v_canje.perfil_id) < v_canje.precio_patas then
    update public.canjes set estado = 'cancelado' where id = v_canje.id;
    return jsonb_build_object('valido', false, 'motivo', 'saldo_insuficiente');
  end if;

  insert into public.movimientos_patas (perfil_id, tipo, cantidad, origen, referencia_id)
  values (v_canje.perfil_id, 'gastada', -v_canje.precio_patas, 'canje', v_canje.id);

  update public.canjes
  set estado = 'validado', validado_por = auth.uid(), validado_en = now()
  where id = v_canje.id;

  return jsonb_build_object(
    'valido', true,
    'canje_id', v_canje.id,
    'premio', (select titulo from public.premios where id = v_canje.premio_id),
    'precio_patas', v_canje.precio_patas
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.comercios enable row level security;
alter table public.usuarios_comercio enable row level security;
alter table public.premios enable row level security;
alter table public.canjes enable row level security;

revoke all on public.comercios, public.usuarios_comercio, public.premios, public.canjes
  from anon, authenticated;
grant select on public.comercios, public.usuarios_comercio, public.premios, public.canjes
  to authenticated;
-- El dueño administra los premios de su comercio desde el panel.
grant insert, update on public.premios to authenticated;

-- ¿El usuario actual es dueño o cajero del comercio?
create function public.es_de_comercio(p_comercio_id uuid, p_solo_dueno boolean default false)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.usuarios_comercio
    where comercio_id = p_comercio_id
      and user_id = auth.uid()
      and (not p_solo_dueno or rol = 'dueno')
  )
$$;

create policy "comercios aprobados o propios" on public.comercios
  for select to authenticated
  using (estado = 'aprobado' or public.es_de_comercio(id));

create policy "membresias propias" on public.usuarios_comercio
  for select to authenticated
  using (user_id = (select auth.uid()) or public.es_de_comercio(comercio_id, true));

create policy "premios visibles" on public.premios
  for select to authenticated
  using (
    (activo and exists (select 1 from public.comercios c where c.id = comercio_id and c.estado = 'aprobado'))
    or public.es_de_comercio(comercio_id)
  );

create policy "dueno crea premios" on public.premios
  for insert to authenticated
  with check (public.es_de_comercio(comercio_id, true));

create policy "dueno edita premios" on public.premios
  for update to authenticated
  using (public.es_de_comercio(comercio_id, true))
  with check (public.es_de_comercio(comercio_id, true));

create policy "canjes propios o del comercio" on public.canjes
  for select to authenticated
  using (perfil_id = (select auth.uid()) or public.es_de_comercio(comercio_id));

-- Realtime: la app escucha su canje para mostrar "Canje exitoso" apenas el cajero valida.
alter publication supabase_realtime add table public.canjes;

-- ---------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------

revoke execute on function
  public.comercio_abierto(jsonb, timestamptz),
  public.saldo_de(uuid),
  public.vencer_codigos(uuid, uuid),
  public.cupo_usado(uuid, date),
  public.motivo_no_canjeable(public.perfiles, uuid),
  public.error_de_motivo(text),
  public.respuesta_canje(public.canjes),
  public.es_de_comercio(uuid, boolean),
  public.comercios_cercanos(double precision, double precision, integer, public.categoria_comercio),
  public.comercios_por_comuna(text, public.categoria_comercio),
  public.ficha_comercio(uuid),
  public.generar_codigo_canje(uuid),
  public.cancelar_canje(uuid),
  public.validar_canje(uuid, text)
from public, anon, authenticated;

grant execute on function
  public.es_de_comercio(uuid, boolean),
  public.comercios_cercanos(double precision, double precision, integer, public.categoria_comercio),
  public.comercios_por_comuna(text, public.categoria_comercio),
  public.ficha_comercio(uuid),
  public.generar_codigo_canje(uuid),
  public.cancelar_canje(uuid),
  public.validar_canje(uuid, text)
to authenticated;
