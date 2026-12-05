-- Hito 2: panel de comercios. Registro (queda pendiente hasta que un admin lo apruebe),
-- premios, horario, equipo y métricas. Validar códigos ya existe (validar_canje).
-- Todas las funciones verifican en el servidor que quien llama es dueño o cajero.

-- ---------------------------------------------------------------------------
-- Validaciones
-- ---------------------------------------------------------------------------

-- RUT chileno con dígito verificador, en formato normalizado 12345678-K.
create function public.rut_valido(p_rut text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_cuerpo text;
  v_dv text;
  v_suma integer := 0;
  v_factor integer := 2;
  v_resto integer;
  v_esperado text;
begin
  if p_rut is null or p_rut !~ '^\d{7,8}-[\dK]$' then
    return false;
  end if;
  v_cuerpo := split_part(p_rut, '-', 1);
  v_dv := split_part(p_rut, '-', 2);
  for i in reverse length(v_cuerpo)..1 loop
    v_suma := v_suma + substr(v_cuerpo, i, 1)::integer * v_factor;
    v_factor := case when v_factor = 7 then 2 else v_factor + 1 end;
  end loop;
  v_resto := 11 - (v_suma % 11);
  v_esperado := case v_resto when 11 then '0' when 10 then 'K' else v_resto::text end;
  return v_dv = v_esperado;
end;
$$;

-- {"lun": [{"abre": "08:00", "cierra": "20:00"}], ...}: solo días conocidos y horas HH:MM.
create function public.horario_valido(p_horario jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p_horario) = 'object'
    and not exists (
      select 1 from jsonb_each(p_horario) d
      where d.key not in ('lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom')
         or jsonb_typeof(d.value) <> 'array'
         or exists (
           select 1 from jsonb_array_elements(d.value) t
           where coalesce(t ->> 'abre', '') !~ '^([01]\d|2[0-3]):[0-5]\d$'
              or coalesce(t ->> 'cierra', '') !~ '^(([01]\d|2[0-3]):[0-5]\d|24:00)$'
              or t ->> 'abre' = t ->> 'cierra'
         )
    )
$$;

-- Es dueño o cajero del comercio; si no, AP018.
create function public.exigir_comercio(p_comercio_id uuid, p_solo_dueno boolean default false)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.es_de_comercio(p_comercio_id, p_solo_dueno) then
    raise exception 'no_autorizado' using errcode = 'AP018';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Registro y datos del comercio
-- ---------------------------------------------------------------------------

create function public.registrar_comercio(
  p_nombre text,
  p_rut text,
  p_direccion text,
  p_comuna text,
  p_lat double precision,
  p_lng double precision,
  p_categoria public.categoria_comercio,
  p_horario jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_correo text;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'no_autenticado' using errcode = 'AP004';
  end if;
  select email into v_correo from auth.users where id = auth.uid();
  if v_correo is null
     or length(trim(coalesce(p_nombre, ''))) not between 2 and 80
     or not public.rut_valido(p_rut)
     or length(trim(coalesce(p_direccion, ''))) < 5
     or nullif(trim(p_comuna), '') is null
     -- Chile continental, aproximado.
     or p_lat is null or p_lng is null or p_lat not between -56 and -17 or p_lng not between -76 and -66
     or not public.horario_valido(coalesce(p_horario, '{}'::jsonb)) then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;

  insert into public.comercios (nombre, rut, direccion, comuna, ubicacion, categoria, horario)
  values (
    trim(p_nombre), p_rut, trim(p_direccion), trim(p_comuna),
    extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
    coalesce(p_categoria, 'otro'), coalesce(p_horario, '{}'::jsonb)
  )
  returning id into v_id;

  insert into public.usuarios_comercio (comercio_id, user_id, rol, correo)
  values (v_id, auth.uid(), 'dueno', v_correo);
  return v_id;
end;
$$;

create function public.mis_comercios()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'nombre', c.nombre, 'estado', c.estado, 'rol', u.rol
         ) order by c.nombre), '[]'::jsonb)
  from public.usuarios_comercio u
  join public.comercios c on c.id = u.comercio_id
  where u.user_id = auth.uid()
$$;

create function public.panel_comercio(p_comercio_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_c public.comercios;
  v_hoy date := public.hoy_chile();
  v_dueno boolean;
begin
  perform public.exigir_comercio(p_comercio_id);
  v_dueno := public.es_de_comercio(p_comercio_id, true);
  select * into v_c from public.comercios where id = p_comercio_id;

  return jsonb_build_object(
    'id', v_c.id,
    'nombre', v_c.nombre,
    'rut', v_c.rut,
    'direccion', v_c.direccion,
    'comuna', v_c.comuna,
    'categoria', v_c.categoria,
    'estado', v_c.estado,
    'horario', v_c.horario,
    'abierto', public.comercio_abierto(v_c.horario),
    'rol', case when v_dueno then 'dueno' else 'cajero' end,
    'premios', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'titulo', p.titulo, 'descripcion', p.descripcion,
               'precio_patas', p.precio_patas, 'cupo_diario', p.cupo_diario, 'activo', p.activo,
               'cupo_usado_hoy', public.cupo_usado(p.id, v_hoy)
             ) order by p.activo desc, p.titulo)
      from public.premios p where p.comercio_id = p_comercio_id
    ), '[]'::jsonb)
  );
end;
$$;

create function public.actualizar_horario_comercio(p_comercio_id uuid, p_horario jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_comercio(p_comercio_id, true);
  if not public.horario_valido(coalesce(p_horario, 'null'::jsonb)) then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  update public.comercios set horario = p_horario where id = p_comercio_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Premios
-- ---------------------------------------------------------------------------

-- Crea (p_premio_id null) o edita un premio. El precio nuevo no afecta códigos ya generados.
create function public.guardar_premio(
  p_comercio_id uuid,
  p_premio_id uuid,
  p_titulo text,
  p_descripcion text,
  p_precio_patas integer,
  p_cupo_diario integer,
  p_activo boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := p_premio_id;
begin
  perform public.exigir_comercio(p_comercio_id, true);
  if length(trim(coalesce(p_titulo, ''))) not between 2 and 80
     or p_precio_patas is null or p_precio_patas <= 0
     or p_cupo_diario is null or p_cupo_diario < 0 then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;

  if v_id is null then
    insert into public.premios (comercio_id, titulo, descripcion, precio_patas, cupo_diario, activo)
    values (p_comercio_id, trim(p_titulo), coalesce(trim(p_descripcion), ''), p_precio_patas,
            p_cupo_diario, coalesce(p_activo, true))
    returning id into v_id;
  else
    update public.premios
    set titulo = trim(p_titulo), descripcion = coalesce(trim(p_descripcion), ''),
        precio_patas = p_precio_patas, cupo_diario = p_cupo_diario, activo = coalesce(p_activo, true)
    where id = v_id and comercio_id = p_comercio_id;
    if not found then
      raise exception 'datos_invalidos' using errcode = 'AP002';
    end if;
  end if;
  return v_id;
end;
$$;

-- Con estas funciones el panel ya no escribe premios directo en la tabla.
revoke insert, update on public.premios from authenticated;
drop policy "dueno crea premios" on public.premios;
drop policy "dueno edita premios" on public.premios;

-- ---------------------------------------------------------------------------
-- Equipo
-- ---------------------------------------------------------------------------

create function public.equipo_comercio(p_comercio_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_comercio(p_comercio_id, true);
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'user_id', u.user_id, 'correo', u.correo, 'rol', u.rol, 'creado_en', u.creado_en
           ) order by u.rol, u.correo)
    from public.usuarios_comercio u where u.comercio_id = p_comercio_id
  ), '[]'::jsonb);
end;
$$;

-- La invitación crea el usuario de Auth, así que la hace la Edge Function invitar-cajero
-- con la service role, después de verificar con es_de_comercio que quien invita es dueño.
create function public.agregar_cajero(p_comercio_id uuid, p_user_id uuid, p_correo text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.usuarios_comercio (comercio_id, user_id, rol, correo)
  values (p_comercio_id, p_user_id, 'cajero', lower(trim(p_correo)))
  on conflict (comercio_id, user_id) do nothing
$$;

create function public.usuario_por_correo(p_correo text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from auth.users where lower(email) = lower(trim(p_correo)) limit 1
$$;

create function public.quitar_cajero(p_comercio_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_comercio(p_comercio_id, true);
  delete from public.usuarios_comercio
  where comercio_id = p_comercio_id and user_id = p_user_id and rol = 'cajero';
end;
$$;

-- ---------------------------------------------------------------------------
-- Métricas
-- ---------------------------------------------------------------------------

create function public.metricas_comercio(p_comercio_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_hoy date := public.hoy_chile();
begin
  perform public.exigir_comercio(p_comercio_id, true);
  return (
    with validados as (
      select k.*, (k.validado_en at time zone 'America/Santiago')::date as dia
      from public.canjes k
      where k.comercio_id = p_comercio_id and k.estado = 'validado'
        and k.validado_en >= (v_hoy - 30)::timestamp at time zone 'America/Santiago'
    )
    select jsonb_build_object(
      'canjes_hoy', (select count(*) from validados where dia = v_hoy),
      'canjes_7_dias', (select count(*) from validados where dia > v_hoy - 7),
      'canjes_30_dias', (select count(*) from validados where dia > v_hoy - 30),
      'personas_30_dias', (select count(distinct perfil_id) from validados where dia > v_hoy - 30),
      'patas_30_dias', (select coalesce(sum(precio_patas), 0) from validados where dia > v_hoy - 30),
      'por_dia', (
        select jsonb_agg(jsonb_build_object('dia', d::date, 'canjes',
                 (select count(*) from validados v where v.dia = d::date)) order by d)
        from generate_series((v_hoy - 13)::timestamp, v_hoy::timestamp, interval '1 day') d
      ),
      'por_premio', coalesce((
        select jsonb_agg(jsonb_build_object('premio', p.titulo, 'canjes', x.n) order by x.n desc)
        from (select premio_id, count(*) as n from validados where dia > v_hoy - 30 group by premio_id) x
        join public.premios p on p.id = x.premio_id
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------

revoke execute on function
  public.rut_valido(text),
  public.horario_valido(jsonb),
  public.exigir_comercio(uuid, boolean),
  public.registrar_comercio(text, text, text, text, double precision, double precision, public.categoria_comercio, jsonb),
  public.mis_comercios(),
  public.panel_comercio(uuid),
  public.actualizar_horario_comercio(uuid, jsonb),
  public.guardar_premio(uuid, uuid, text, text, integer, integer, boolean),
  public.equipo_comercio(uuid),
  public.agregar_cajero(uuid, uuid, text),
  public.usuario_por_correo(text),
  public.quitar_cajero(uuid, uuid),
  public.metricas_comercio(uuid)
from public, anon, authenticated;

grant execute on function
  public.registrar_comercio(text, text, text, text, double precision, double precision, public.categoria_comercio, jsonb),
  public.mis_comercios(),
  public.panel_comercio(uuid),
  public.actualizar_horario_comercio(uuid, jsonb),
  public.guardar_premio(uuid, uuid, text, text, integer, integer, boolean),
  public.equipo_comercio(uuid),
  public.quitar_cajero(uuid, uuid),
  public.metricas_comercio(uuid)
to authenticated;

-- Solo la Edge Function invitar-cajero (service role).
grant execute on function
  public.agregar_cajero(uuid, uuid, text),
  public.usuario_por_correo(text)
to service_role;
