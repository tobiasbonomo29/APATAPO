-- Hito 2: foto del local. El dueño la sube desde el panel a Storage (bucket público
-- "comercios", carpeta = id del comercio; ver la migración _storage_ siguiente) y guarda
-- la ruta con actualizar_foto_comercio. La ficha de la app muestra fotos[1] como portada.
--
-- En comercios.fotos se guarda la ruta dentro del bucket ("<comercio_id>/<uuid>.jpg"), no
-- la URL: la URL pública la arma la app o la web con la URL de Supabase del entorno.
--
-- Error de negocio nuevo: AP020 foto_invalida.

-- Comercio dueño de un objeto del bucket, según su carpeta. Null si la ruta no empieza
-- con un uuid (las políticas de Storage la usan y no deben fallar con rutas raras).
create function public.comercio_de_ruta(p_ruta text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when split_part(p_ruta, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then split_part(p_ruta, '/', 1)::uuid
  end
$$;

-- Reemplaza la foto del comercio (p_ruta null la quita). Devuelve la ruta anterior, para
-- que el panel borre el archivo viejo de Storage.
create function public.actualizar_foto_comercio(p_comercio_id uuid, p_ruta text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_anterior text;
begin
  perform public.exigir_comercio(p_comercio_id, true);

  if p_ruta is not null and (
    public.comercio_de_ruta(p_ruta) is distinct from p_comercio_id
    or p_ruta !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$'
  ) then
    raise exception 'foto_invalida' using errcode = 'AP020';
  end if;

  select fotos[1] into v_anterior from public.comercios where id = p_comercio_id for update;

  update public.comercios
  set fotos = case when p_ruta is null then '{}'::text[] else array[p_ruta] end
  where id = p_comercio_id;

  return v_anterior;
end;
$$;

-- El panel necesita la foto actual: se agrega "fotos" a la respuesta.
create or replace function public.panel_comercio(p_comercio_id uuid)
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
    'fotos', to_jsonb(v_c.fotos),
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

revoke execute on function
  public.comercio_de_ruta(text),
  public.actualizar_foto_comercio(uuid, text)
from public, anon, authenticated;

-- comercio_de_ruta la evalúan las políticas de Storage con el rol de quien sube.
grant execute on function
  public.comercio_de_ruta(text),
  public.actualizar_foto_comercio(uuid, text)
to authenticated;
