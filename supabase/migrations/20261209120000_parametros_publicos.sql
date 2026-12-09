-- Parámetros públicos para el sitio web (landing y página de comercios).
--
-- El sitio muestra las reglas del programa (pasos por Pata, tope diario, racha,
-- vencimiento, frecuencia de canje) sin sesión. En vez de abrir la tabla a anon, esta
-- función devuelve solo los parámetros marcados como públicos, como un objeto
-- { clave: valor }. Los umbrales de antifraude (publico = false) nunca salen.

create function public.parametros_publicos()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(p.clave, p.valor), '{}'::jsonb)
  from public.parametros p
  where p.publico
$$;

comment on function public.parametros_publicos() is
  'Parámetros con publico = true, para el sitio web sin sesión.';

revoke execute on function public.parametros_publicos() from public;
grant execute on function public.parametros_publicos() to anon, authenticated;
