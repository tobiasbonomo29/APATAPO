-- Hito 3: tokens de Expo Notifications. Un token pertenece a un solo perfil (si otra cuenta
-- inicia sesión en el mismo teléfono, el token pasa a esa cuenta). La app no lee la tabla:
-- solo registra y borra su propio token con funciones.

create table public.tokens_push (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[.+\]$'),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  plataforma text not null check (plataforma in ('ios', 'android')),
  actualizado_en timestamptz not null default now()
);

create index tokens_push_perfil_idx on public.tokens_push (perfil_id);

alter table public.tokens_push enable row level security;
revoke all on public.tokens_push from anon, authenticated;

create function public.registrar_token_push(p_token text, p_plataforma text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_perfil public.perfiles := public.perfil_actual();
begin
  if p_token !~ '^Expo(nent)?PushToken\[.+\]$' or p_plataforma not in ('ios', 'android') then
    raise exception 'datos_invalidos' using errcode = 'AP002';
  end if;
  insert into public.tokens_push (token, perfil_id, plataforma)
  values (p_token, v_perfil.id, p_plataforma)
  on conflict (token) do update
    set perfil_id = excluded.perfil_id, plataforma = excluded.plataforma, actualizado_en = now();
end;
$$;

-- Al cerrar sesión: el teléfono deja de recibir avisos de esa cuenta.
create function public.eliminar_token_push(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.tokens_push
  where token = p_token and perfil_id = (public.perfil_actual()).id
$$;

revoke execute on function
  public.registrar_token_push(text, text),
  public.eliminar_token_push(text)
from public, anon;

grant execute on function
  public.registrar_token_push(text, text),
  public.eliminar_token_push(text)
to authenticated;
