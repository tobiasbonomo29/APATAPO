-- Hito 3: backoffice. Las personas administradoras se dan de alta a mano en la tabla
-- administradores (por SQL, desde el panel de Supabase del entorno). Todas las funciones
-- admin_* verifican el rol en el servidor y dejan registro en auditoria_admin.

create table public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  correo text not null,
  creado_en timestamptz not null default now()
);

create table public.auditoria_admin (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users (id) on delete set null,
  accion text not null,
  objetivo text,
  detalle jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now()
);

create index auditoria_admin_creado_idx on public.auditoria_admin (creado_en desc);

alter table public.administradores enable row level security;
alter table public.auditoria_admin enable row level security;
revoke all on public.administradores, public.auditoria_admin from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.administradores where user_id = auth.uid())
$$;

create function public.exigir_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.es_admin() then
    raise exception 'no_autorizado' using errcode = 'AP018';
  end if;
  return auth.uid();
end;
$$;

create function public.auditar(p_accion text, p_objetivo text, p_detalle jsonb default '{}'::jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.auditoria_admin (admin_id, accion, objetivo, detalle)
  values (auth.uid(), p_accion, p_objetivo, p_detalle)
$$;

-- ---------------------------------------------------------------------------
-- Resumen
-- ---------------------------------------------------------------------------

create function public.admin_resumen()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return jsonb_build_object(
    'comercios_pendientes', (select count(*) from public.comercios where estado = 'pendiente'),
    'alertas_abiertas', (select count(*) from public.alertas_fraude where estado = 'abierta'),
    'personas', (select count(*) from public.perfiles where fecha_nacimiento is not null),
    'canjes_hoy', (
      select count(*) from public.canjes
      where estado = 'validado'
        and (validado_en at time zone 'America/Santiago')::date = public.hoy_chile()
    ),
    'desafio_activo', (select titulo from public.desafios where estado = 'activo')
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Comercios
-- ---------------------------------------------------------------------------

create function public.admin_comercios(
  p_busqueda text default null,
  p_estado public.estado_comercio default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.creado_en desc)
    from (
      select c.id, c.nombre, c.rut, c.direccion, c.comuna, c.categoria, c.plan, c.estado,
             c.creado_en,
             (select count(*) from public.canjes k
              where k.comercio_id = c.id and k.estado = 'validado') as canjes_validados,
             (select u.correo from public.usuarios_comercio u
              where u.comercio_id = c.id and u.rol = 'dueno' limit 1) as correo_dueno
      from public.comercios c
      where (p_estado is null or c.estado = p_estado)
        and (p_busqueda is null or c.nombre ilike '%' || p_busqueda || '%'
             or c.rut ilike '%' || p_busqueda || '%' or c.comuna ilike '%' || p_busqueda || '%')
      order by c.creado_en desc
      limit 200
    ) x
  ), '[]'::jsonb);
end;
$$;

create function public.admin_actualizar_comercio(
  p_comercio_id uuid,
  p_estado public.estado_comercio,
  p_categoria public.categoria_comercio
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.comercios;
begin
  perform public.exigir_admin();
  select * into v_antes from public.comercios where id = p_comercio_id for update;
  if not found then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  update public.comercios set estado = p_estado, categoria = p_categoria where id = p_comercio_id;
  perform public.auditar('comercio_actualizado', p_comercio_id::text, jsonb_build_object(
    'estado', jsonb_build_array(v_antes.estado, p_estado),
    'categoria', jsonb_build_array(v_antes.categoria, p_categoria)
  ));
end;
$$;

-- ---------------------------------------------------------------------------
-- Desafíos
-- ---------------------------------------------------------------------------

create function public.admin_desafios()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(d) - 'creado_en' || jsonb_build_object(
             'participantes', (select count(*) from public.participaciones p where p.desafio_id = d.id),
             'ganadores', (select count(*) from public.participaciones p
                           where p.desafio_id = d.id and p.premio_ganado))
           order by d.inicio desc)
    from public.desafios d
  ), '[]'::jsonb);
end;
$$;

-- Crea (p_id null) o edita un desafío en borrador. Devuelve el id.
create function public.admin_guardar_desafio(
  p_id uuid,
  p_marca text,
  p_titulo text,
  p_descripcion text,
  p_meta_pasos bigint,
  p_aporte_minimo integer,
  p_inicio date,
  p_fin date,
  p_premio text,
  p_requiere_meta boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  perform public.exigir_admin();
  if nullif(trim(p_marca), '') is null or nullif(trim(p_premio), '') is null
     or p_meta_pasos is null or p_meta_pasos <= 0 or p_aporte_minimo is null or p_aporte_minimo <= 0
     or p_inicio is null or p_fin is null or p_fin < p_inicio then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;

  if v_id is null then
    insert into public.desafios (marca, titulo, descripcion, meta_pasos, aporte_minimo, inicio, fin, premio, requiere_meta)
    values (trim(p_marca), trim(p_titulo), coalesce(trim(p_descripcion), ''), p_meta_pasos,
            p_aporte_minimo, p_inicio, p_fin, trim(p_premio), coalesce(p_requiere_meta, true))
    returning id into v_id;
  else
    update public.desafios
    set marca = trim(p_marca), titulo = trim(p_titulo), descripcion = coalesce(trim(p_descripcion), ''),
        meta_pasos = p_meta_pasos, aporte_minimo = p_aporte_minimo, inicio = p_inicio, fin = p_fin,
        premio = trim(p_premio), requiere_meta = coalesce(p_requiere_meta, true)
    where id = v_id and estado = 'borrador';
    if not found then
      raise exception 'datos_invalidos' using errcode = 'AP002';
    end if;
  end if;

  perform public.auditar('desafio_guardado', v_id::text, jsonb_build_object('titulo', p_titulo));
  return v_id;
end;
$$;

create function public.admin_activar_desafio(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  if exists (select 1 from public.desafios where estado = 'activo') then
    raise exception 'desafio_activo_existente' using errcode = 'AP019';
  end if;
  update public.desafios set estado = 'activo'
  where id = p_id and estado = 'borrador' and fin >= public.hoy_chile();
  if not found then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  perform public.auditar('desafio_activado', p_id::text);
end;
$$;

create function public.admin_cerrar_desafio(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_r jsonb;
begin
  perform public.exigir_admin();
  v_r := public.cerrar_desafio(p_id);
  perform public.auditar('desafio_cerrado', p_id::text, v_r);
  return v_r;
end;
$$;

-- ---------------------------------------------------------------------------
-- Alertas de fraude, cuentas y ajustes
-- ---------------------------------------------------------------------------

create function public.admin_alertas(p_estado public.estado_alerta default 'abierta')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', a.id, 'tipo', a.tipo, 'detalle', a.detalle, 'estado', a.estado,
             'creado_en', a.creado_en, 'revisada_en', a.revisada_en,
             'perfil_id', a.perfil_id, 'perfil_nombre', p.nombre, 'perfil_estado', p.estado,
             'comercio_id', a.comercio_id, 'comercio_nombre', c.nombre, 'comercio_estado', c.estado
           ) order by a.creado_en desc)
    from (
      select * from public.alertas_fraude
      where estado = p_estado
      order by creado_en desc
      limit 200
    ) a
    left join public.perfiles p on p.id = a.perfil_id
    left join public.comercios c on c.id = a.comercio_id
  ), '[]'::jsonb);
end;
$$;

create function public.admin_revisar_alerta(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  update public.alertas_fraude
  set estado = 'revisada', revisada_por = auth.uid(), revisada_en = now()
  where id = p_id and estado = 'abierta';
  if found then
    perform public.auditar('alerta_revisada', p_id::text);
  end if;
end;
$$;

create function public.admin_cambiar_estado_perfil(p_perfil_id uuid, p_estado public.estado_perfil)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes public.estado_perfil;
begin
  perform public.exigir_admin();
  select estado into v_antes from public.perfiles where id = p_perfil_id for update;
  if not found then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  update public.perfiles set estado = p_estado where id = p_perfil_id;
  perform public.auditar('perfil_estado', p_perfil_id::text,
    jsonb_build_object('estado', jsonb_build_array(v_antes, p_estado)));
end;
$$;

-- El saldo nunca se edita: el ajuste es un movimiento con motivo (CLAUDE.md, sección 4).
create function public.admin_ajustar_patas(p_perfil_id uuid, p_cantidad integer, p_motivo text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_saldo integer;
begin
  perform public.exigir_admin();
  if p_cantidad is null or p_cantidad = 0 or length(trim(coalesce(p_motivo, ''))) < 5 then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  perform 1 from public.perfiles where id = p_perfil_id for update;
  if not found then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  v_saldo := public.saldo_de(p_perfil_id);
  if v_saldo + p_cantidad < 0 then
    raise exception 'saldo_insuficiente' using errcode = 'AP013';
  end if;
  insert into public.movimientos_patas (perfil_id, tipo, cantidad, motivo)
  values (p_perfil_id, 'ajuste', p_cantidad, trim(p_motivo));
  perform public.auditar('patas_ajustadas', p_perfil_id::text,
    jsonb_build_object('cantidad', p_cantidad, 'motivo', trim(p_motivo)));
  return v_saldo + p_cantidad;
end;
$$;

-- ---------------------------------------------------------------------------
-- Parámetros
-- ---------------------------------------------------------------------------

create function public.admin_parametros()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'clave', clave, 'valor', valor, 'descripcion', descripcion,
             'actualizado_en', actualizado_en) order by clave)
    from public.parametros
  ), '[]'::jsonb);
end;
$$;

-- El nuevo valor debe ser del mismo tipo que el actual; los números, enteros >= 0.
create function public.admin_actualizar_parametro(p_clave text, p_valor jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_antes jsonb;
begin
  perform public.exigir_admin();
  select valor into v_antes from public.parametros where clave = p_clave for update;
  if not found or p_valor is null or jsonb_typeof(p_valor) <> jsonb_typeof(v_antes)
     or (jsonb_typeof(p_valor) = 'number'
         and ((p_valor #>> '{}')::numeric < 0 or (p_valor #>> '{}')::numeric % 1 <> 0)) then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  begin
    update public.parametros
    set valor = p_valor, actualizado_por = auth.uid(), actualizado_en = now()
    where clave = p_clave;
  exception when check_violation then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end;
  perform public.auditar('parametro_actualizado', p_clave,
    jsonb_build_object('antes', v_antes, 'despues', p_valor));
end;
$$;

-- ---------------------------------------------------------------------------
-- Búsquedas
-- ---------------------------------------------------------------------------

create function public.admin_usuarios(p_busqueda text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.creado_en desc)
    from (
      select p.id, p.nombre, p.comuna, p.celular, p.celular_verificado, p.estado, p.creado_en,
             public.saldo_de(p.id) as saldo,
             (select count(*) from public.perfiles o
              where o.device_id = p.device_id and o.id <> p.id) as cuentas_mismo_dispositivo
      from public.perfiles p
      where p.fecha_nacimiento is not null
        and (p_busqueda is null or p.nombre ilike '%' || p_busqueda || '%'
             or p.celular like '%' || p_busqueda || '%' or p.id::text = p_busqueda)
      order by p.creado_en desc
      limit 100
    ) x
  ), '[]'::jsonb);
end;
$$;

create function public.admin_canjes(p_busqueda text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(x) order by x.creado_en desc)
    from (
      select k.id, k.codigo, k.estado, k.precio_patas, k.creado_en, k.validado_en,
             pr.titulo as premio, c.nombre as comercio, p.nombre as persona, k.perfil_id
      from public.canjes k
      join public.premios pr on pr.id = k.premio_id
      join public.comercios c on c.id = k.comercio_id
      join public.perfiles p on p.id = k.perfil_id
      where p_busqueda is null or c.nombre ilike '%' || p_busqueda || '%'
            or p.nombre ilike '%' || p_busqueda || '%' or pr.titulo ilike '%' || p_busqueda || '%'
            or k.codigo = p_busqueda
      order by k.creado_en desc
      limit 100
    ) x
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

revoke execute on function
  public.es_admin(),
  public.exigir_admin(),
  public.auditar(text, text, jsonb),
  public.admin_resumen(),
  public.admin_comercios(text, public.estado_comercio),
  public.admin_actualizar_comercio(uuid, public.estado_comercio, public.categoria_comercio),
  public.admin_desafios(),
  public.admin_guardar_desafio(uuid, text, text, text, bigint, integer, date, date, text, boolean),
  public.admin_activar_desafio(uuid),
  public.admin_cerrar_desafio(uuid),
  public.admin_alertas(public.estado_alerta),
  public.admin_revisar_alerta(uuid),
  public.admin_cambiar_estado_perfil(uuid, public.estado_perfil),
  public.admin_ajustar_patas(uuid, integer, text),
  public.admin_parametros(),
  public.admin_actualizar_parametro(text, jsonb),
  public.admin_usuarios(text),
  public.admin_canjes(text)
from public, anon, authenticated;

-- Cada función verifica el rol adentro; el grant solo permite llamarlas con sesión.
grant execute on function
  public.es_admin(),
  public.admin_resumen(),
  public.admin_comercios(text, public.estado_comercio),
  public.admin_actualizar_comercio(uuid, public.estado_comercio, public.categoria_comercio),
  public.admin_desafios(),
  public.admin_guardar_desafio(uuid, text, text, text, bigint, integer, date, date, text, boolean),
  public.admin_activar_desafio(uuid),
  public.admin_cerrar_desafio(uuid),
  public.admin_alertas(public.estado_alerta),
  public.admin_revisar_alerta(uuid),
  public.admin_cambiar_estado_perfil(uuid, public.estado_perfil),
  public.admin_ajustar_patas(uuid, integer, text),
  public.admin_parametros(),
  public.admin_actualizar_parametro(text, jsonb),
  public.admin_usuarios(text),
  public.admin_canjes(text)
to authenticated;
