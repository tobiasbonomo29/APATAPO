-- admin_actualizar_comercio: estado o categoría en null significa "dejar como está" (por
-- ejemplo, pausar un comercio desde una alerta sin tocar su categoría).

create or replace function public.admin_actualizar_comercio(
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
  v_estado public.estado_comercio;
  v_categoria public.categoria_comercio;
begin
  perform public.exigir_admin();
  select * into v_antes from public.comercios where id = p_comercio_id for update;
  if not found then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  v_estado := coalesce(p_estado, v_antes.estado);
  v_categoria := coalesce(p_categoria, v_antes.categoria);
  update public.comercios set estado = v_estado, categoria = v_categoria where id = p_comercio_id;
  perform public.auditar('comercio_actualizado', p_comercio_id::text, jsonb_build_object(
    'estado', jsonb_build_array(v_antes.estado, v_estado),
    'categoria', jsonb_build_array(v_antes.categoria, v_categoria)
  ));
end;
$$;
