-- Hito 1: onboarding, verificación de celular, sincronización de pasos y resumen de Inicio.
--
-- Errores de negocio: SQLSTATE propios con prefijo AP, para que la app los traduzca a
-- textos de packages/shared sin depender del mensaje.
--   AP001 menor_de_edad          AP004 no_autenticado
--   AP002 datos_invalidos        AP005 onboarding_incompleto
--   AP003 cuenta_bloqueada

-- ---------------------------------------------------------------------------
-- Parámetros nuevos y visibilidad
-- ---------------------------------------------------------------------------

update public.parametros set publico = true where clave = 'dias_atras_pasos';

insert into public.parametros (clave, valor, descripcion, publico) values
  ('vencimiento_dias', '60', 'Días de vigencia de una Pata desde el día en que se ganó.', true),
  ('racha_pasos_minimos', '6000', 'Pasos mínimos de un día para que cuente en la racha.', true),
  ('racha_dias', '7', 'Días seguidos necesarios para el bono de racha.', true),
  ('racha_bono_patas', '5', 'Patas del bono de racha.', true);

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

create function public.hoy_chile()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'America/Santiago')::date $$;

create function public.parametro_int(p_clave text)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  v integer;
begin
  select (valor #>> '{}')::integer into v from public.parametros where clave = p_clave;
  if v is null then
    raise exception 'Falta el parámetro %', p_clave;
  end if;
  return v;
end;
$$;

create function public.parametro_bool(p_clave text)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  v boolean;
begin
  select (valor #>> '{}')::boolean into v from public.parametros where clave = p_clave;
  if v is null then
    raise exception 'Falta el parámetro %', p_clave;
  end if;
  return v;
end;
$$;

-- ---------------------------------------------------------------------------
-- Celular verificado
-- ---------------------------------------------------------------------------

-- Supabase confirma el teléfono después del alta (verifyOtp) y también cuando una persona
-- que entró con Apple o Google agrega y verifica su celular antes del primer canje.
create function public.sincronizar_celular_de_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.perfiles
  set celular = new.phone,
      celular_verificado = new.phone is not null and new.phone_confirmed_at is not null
  where id = new.id;
  return new;
end;
$$;

create trigger al_actualizar_celular
  after update of phone, phone_confirmed_at on auth.users
  for each row
  when (old.phone is distinct from new.phone
        or old.phone_confirmed_at is distinct from new.phone_confirmed_at)
  execute function public.sincronizar_celular_de_auth();

-- ---------------------------------------------------------------------------
-- Perfil propio (validaciones comunes)
-- ---------------------------------------------------------------------------

create function public.perfil_actual()
returns public.perfiles
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v public.perfiles;
begin
  if auth.uid() is null then
    raise exception 'no_autenticado' using errcode = 'AP004';
  end if;
  select * into v from public.perfiles where id = auth.uid();
  if not found then
    raise exception 'no_autenticado' using errcode = 'AP004';
  end if;
  if v.estado = 'bloqueado' then
    raise exception 'cuenta_bloqueada' using errcode = 'AP003';
  end if;
  return v;
end;
$$;

-- ---------------------------------------------------------------------------
-- Onboarding
-- ---------------------------------------------------------------------------

create function public.completar_onboarding(
  p_nombre text,
  p_fecha_nacimiento date,
  p_comuna text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
  v_nacimiento date := coalesce(v_perfil.fecha_nacimiento, p_fecha_nacimiento);
begin
  if length(trim(coalesce(p_nombre, ''))) not between 2 and 60
     or length(trim(coalesce(p_comuna, ''))) not between 2 and 40
     or v_nacimiento is null
     or v_nacimiento > public.hoy_chile() then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;

  -- Menor de 18: no continúa y no se guarda su fecha de nacimiento.
  if v_nacimiento > (public.hoy_chile() - interval '18 years')::date then
    raise exception 'menor_de_edad' using errcode = 'AP001';
  end if;

  -- La fecha de nacimiento se fija una sola vez: no se puede cambiar después.
  update public.perfiles
  set nombre = trim(p_nombre),
      comuna = trim(p_comuna),
      fecha_nacimiento = v_nacimiento
  where id = v_perfil.id;
end;
$$;

-- Guarda el identificador del dispositivo. Devuelve true si el mismo dispositivo ya está
-- asociado a otra cuenta (regla: un dispositivo por cuenta; se bloquea el canje).
create function public.registrar_dispositivo(p_device_id text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
begin
  if length(coalesce(p_device_id, '')) not between 8 and 200 then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;

  update public.perfiles set device_id = p_device_id where id = v_perfil.id;

  return exists (
    select 1 from public.perfiles where device_id = p_device_id and id <> v_perfil.id
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Sincronización de pasos
-- ---------------------------------------------------------------------------

-- Patas que corresponden a un día de pasos: conversión con redondeo hacia abajo y tope.
create function public.patas_por_pasos(p_pasos integer)
returns integer
language plpgsql
stable
set search_path = ''
as $$
declare
  v_pasos_por_pata integer := public.parametro_int('pasos_por_pata');
begin
  if v_pasos_por_pata <= 0 then
    raise exception 'pasos_por_pata debe ser mayor que 0';
  end if;
  return least(greatest(p_pasos, 0) / v_pasos_por_pata, public.parametro_int('tope_diario_patas'));
end;
$$;

-- Recibe los totales diarios leídos del teléfono:
--   [{"fecha": "2026-12-03", "pasos": 8421, "fuente": "healthkit"}, ...]
-- Por cada día dentro de la ventana permitida guarda el mayor total visto y otorga las
-- Patas que falten (idempotente: reenviar los mismos datos no otorga nada de nuevo).
create function public.sincronizar_pasos(p_dias jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
  v_hoy date := public.hoy_chile();
  v_desde date;
  v_umbral integer := public.parametro_int('pasos_dia_sospechoso');
  v_vencimiento integer := public.parametro_int('vencimiento_dias');
  v_dia jsonb;
  v_fecha date;
  v_pasos integer;
  v_fuente text;
  v_fila public.pasos_diarios;
  v_corresponden integer;
  v_otorgadas integer := 0;
  v_procesados integer := 0;
begin
  if v_perfil.fecha_nacimiento is null then
    raise exception 'onboarding_incompleto' using errcode = 'AP005';
  end if;
  if jsonb_typeof(p_dias) <> 'array' or jsonb_array_length(p_dias) > 31 then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;

  v_desde := v_hoy - least(public.parametro_int('dias_atras_pasos'), 30);
  if public.parametro_bool('limitar_pasos_desde_registro') then
    v_desde := greatest(v_desde, (v_perfil.creado_en at time zone 'America/Santiago')::date);
  end if;

  for v_dia in select * from jsonb_array_elements(p_dias) loop
    begin
      v_fecha := (v_dia ->> 'fecha')::date;
      v_pasos := (v_dia ->> 'pasos')::integer;
      v_fuente := left(coalesce(v_dia ->> 'fuente', 'desconocida'), 100);
    exception when others then
      raise exception 'datos_invalidos' using errcode = 'AP002';
    end;

    if v_fecha is null or v_pasos is null or v_pasos < 0 or v_pasos > 300000 then
      raise exception 'datos_invalidos' using errcode = 'AP002';
    end if;

    -- Fuera de la ventana (muy antiguo, anterior al registro o futuro): se ignora.
    continue when v_fecha < v_desde or v_fecha > v_hoy;

    -- El upsert bloquea la fila hasta el final de la transacción, así que dos
    -- sincronizaciones simultáneas del mismo día se serializan y no otorgan dos veces.
    insert into public.pasos_diarios as pd (perfil_id, fecha, pasos, fuente, sospechoso)
    values (v_perfil.id, v_fecha, v_pasos, v_fuente, v_pasos > v_umbral)
    on conflict (perfil_id, fecha) do update
      set pasos = greatest(pd.pasos, excluded.pasos),
          fuente = case when excluded.pasos > pd.pasos then excluded.fuente else pd.fuente end,
          sospechoso = pd.sospechoso or greatest(pd.pasos, excluded.pasos) > v_umbral,
          sincronizado_en = now()
    returning * into v_fila;

    v_procesados := v_procesados + 1;

    -- Un día marcado como sospechoso no otorga Patas nuevas hasta que el admin lo revise.
    continue when v_fila.sospechoso;

    v_corresponden := public.patas_por_pasos(v_fila.pasos);
    if v_corresponden > v_fila.patas_otorgadas then
      insert into public.movimientos_patas
        (perfil_id, tipo, cantidad, origen, referencia_id, vence_el)
      values
        (v_perfil.id, 'ganada', v_corresponden - v_fila.patas_otorgadas, 'pasos', v_fila.id,
         v_fecha + v_vencimiento);

      update public.pasos_diarios set patas_otorgadas = v_corresponden where id = v_fila.id;
      v_otorgadas := v_otorgadas + (v_corresponden - v_fila.patas_otorgadas);
    end if;
  end loop;

  return jsonb_build_object(
    'dias_procesados', v_procesados,
    'patas_otorgadas', v_otorgadas,
    'desde', v_desde,
    'hoy', v_hoy
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Resumen de Inicio
-- ---------------------------------------------------------------------------

create function public.resumen_inicio()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
  v_hoy date := public.hoy_chile();
  v_dias integer := public.parametro_int('racha_dias');
  v_minimo integer := public.parametro_int('racha_pasos_minimos');
begin
  return jsonb_build_object(
    'nombre', v_perfil.nombre,
    'celular_verificado', v_perfil.celular_verificado,
    'saldo', coalesce((select sum(cantidad) from public.movimientos_patas
                       where perfil_id = v_perfil.id), 0),
    'hoy', jsonb_build_object(
      'fecha', v_hoy,
      'pasos', coalesce((select pasos from public.pasos_diarios
                         where perfil_id = v_perfil.id and fecha = v_hoy), 0),
      'patas', coalesce((select patas_otorgadas from public.pasos_diarios
                         where perfil_id = v_perfil.id and fecha = v_hoy), 0)
    ),
    'meta_pasos', public.parametro_int('meta_diaria_pasos'),
    'tope_patas', public.parametro_int('tope_diario_patas'),
    'pasos_por_pata', public.parametro_int('pasos_por_pata'),
    'racha', jsonb_build_object(
      'pasos_minimos', v_minimo,
      'bono_patas', public.parametro_int('racha_bono_patas'),
      'dias', (
        select jsonb_agg(jsonb_build_object(
                 'fecha', d.fecha,
                 'pasos', coalesce(p.pasos, 0),
                 'cumple', coalesce(p.pasos, 0) >= v_minimo
               ) order by d.fecha)
        from generate_series(v_hoy - (v_dias - 1), v_hoy, interval '1 day') as g(dia)
        cross join lateral (select g.dia::date as fecha) d
        left join public.pasos_diarios p on p.perfil_id = v_perfil.id and p.fecha = d.fecha
      )
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Permisos de ejecución
-- ---------------------------------------------------------------------------

revoke execute on function
  public.hoy_chile(),
  public.parametro_int(text),
  public.parametro_bool(text),
  public.sincronizar_celular_de_auth(),
  public.perfil_actual(),
  public.patas_por_pasos(integer),
  public.completar_onboarding(text, date, text),
  public.registrar_dispositivo(text),
  public.sincronizar_pasos(jsonb),
  public.resumen_inicio()
from public, anon, authenticated;

grant execute on function
  public.completar_onboarding(text, date, text),
  public.registrar_dispositivo(text),
  public.sincronizar_pasos(jsonb),
  public.resumen_inicio()
to authenticated;
