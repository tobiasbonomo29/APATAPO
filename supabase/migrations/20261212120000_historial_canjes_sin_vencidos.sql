-- El historial de canjes mostraba como "Código activo" los códigos pendientes ya vencidos
-- (se marcan 'vencido' recién en la próxima operación de canje o en el cierre diario).
-- Ahora un pendiente solo aparece mientras está vigente. Mismo criterio que cupo_usado.
create or replace function public.historial_canjes()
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
    where perfil_id = (public.perfil_actual()).id
      and (estado = 'validado' or (estado = 'pendiente' and expira_en > now()))
    order by creado_en desc
    limit 100
  ) c
  join public.premios pr on pr.id = c.premio_id
  join public.comercios co on co.id = c.comercio_id
$$;
