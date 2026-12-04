-- Hito 3: aviso de Patas por vencer. Una vez por semana, si a la persona le quedan Patas
-- sin gastar que vencen en los próximos dias_aviso_vencimiento días, recibe un aviso con el
-- total. Semanal (y no por fecha de vencimiento) para no avisar todos los días a quien
-- camina a diario.

alter type public.tipo_notificacion add value 'patas_por_vencer';

insert into public.parametros (clave, valor, descripcion, publico) values
  ('dias_aviso_vencimiento', '7',
    'Se avisa de las Patas que vencen dentro de esta cantidad de días (aviso semanal).', false);

create function public.avisar_patas_por_vencer(p_hoy date default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoy date := coalesce(p_hoy, public.hoy_chile());
  v_dias integer := public.parametro_int('dias_aviso_vencimiento');
  -- Lunes de la semana: una sola referencia por persona y semana.
  v_semana date := date_trunc('week', v_hoy)::date;
  v_perfil uuid;
  v_patas integer;
  v_primera date;
  v_n integer := 0;
begin
  for v_perfil in
    select distinct perfil_id from public.movimientos_patas
    where cantidad > 0 and vence_el > v_hoy and vence_el <= v_hoy + v_dias
  loop
    select coalesce(sum(restante), 0), min(vence_el) into v_patas, v_primera
    from public.lotes_patas(v_perfil)
    where restante > 0 and vence_el > v_hoy and vence_el <= v_hoy + v_dias;

    if v_patas > 0 then
      insert into public.notificaciones (perfil_id, tipo, datos, referencia_id)
      values (
        v_perfil, 'patas_por_vencer',
        jsonb_build_object('patas', v_patas, 'desde', v_primera, 'dias', v_dias),
        md5(v_perfil::text || ':' || v_semana::text)::uuid
      )
      on conflict do nothing;
      if found then
        v_n := v_n + 1;
      end if;
    end if;
  end loop;
  return v_n;
end;
$$;

revoke execute on function public.avisar_patas_por_vencer(date) from public, anon, authenticated;
