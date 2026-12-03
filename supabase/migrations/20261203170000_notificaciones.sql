-- Hito 3: notificaciones dentro de la app (pantalla 8). Cada aviso guarda un tipo y datos;
-- el texto lo arma la app con los textos centralizados en packages/shared. El envío push
-- (Expo Notifications) se engancha después sobre esta misma tabla.

create type public.tipo_notificacion as enum ('canje_validado', 'premio_desafio');

create table public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  tipo public.tipo_notificacion not null,
  datos jsonb not null default '{}'::jsonb,
  -- Evita duplicados si el evento que la origina se procesa dos veces.
  referencia_id uuid not null,
  leida boolean not null default false,
  creado_en timestamptz not null default now(),
  unique (perfil_id, tipo, referencia_id)
);

create index notificaciones_perfil_idx on public.notificaciones (perfil_id, creado_en desc);

alter table public.notificaciones enable row level security;
revoke all on public.notificaciones from anon, authenticated;
grant select on public.notificaciones to authenticated;

create policy "notificaciones propias" on public.notificaciones
  for select to authenticated using (perfil_id = (select auth.uid()));

-- Para que la app pueda actualizar el contador en vivo.
alter publication supabase_realtime add table public.notificaciones;

-- ---------------------------------------------------------------------------
-- Origen de los avisos
-- ---------------------------------------------------------------------------

create function public.notificar_canje_validado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.estado = 'validado' and old.estado is distinct from 'validado' then
    insert into public.notificaciones (perfil_id, tipo, datos, referencia_id)
    select new.perfil_id, 'canje_validado',
           jsonb_build_object('premio', p.titulo, 'comercio', c.nombre, 'patas', new.precio_patas),
           new.id
    from public.premios p
    join public.comercios c on c.id = p.comercio_id
    where p.id = new.premio_id
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger canjes_notificar_validado
  after update of estado on public.canjes
  for each row execute function public.notificar_canje_validado();

create function public.notificar_premio_desafio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.premio_ganado and (tg_op = 'INSERT' or not old.premio_ganado) then
    insert into public.notificaciones (perfil_id, tipo, datos, referencia_id)
    select new.perfil_id, 'premio_desafio',
           jsonb_build_object('titulo', d.titulo, 'marca', d.marca, 'premio', d.premio),
           new.desafio_id
    from public.desafios d
    where d.id = new.desafio_id
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger participaciones_notificar_premio
  after insert or update of premio_ganado on public.participaciones
  for each row execute function public.notificar_premio_desafio();

-- ---------------------------------------------------------------------------
-- Funciones para la app
-- ---------------------------------------------------------------------------

create function public.mis_notificaciones()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', n.id, 'tipo', n.tipo, 'datos', n.datos, 'leida', n.leida, 'creado_en', n.creado_en
  ) order by n.creado_en desc), '[]'::jsonb)
  from (
    select * from public.notificaciones
    where perfil_id = (public.perfil_actual()).id
    order by creado_en desc
    limit 50
  ) n
$$;

create function public.notificaciones_sin_leer()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.notificaciones
  where perfil_id = (public.perfil_actual()).id and not leida
$$;

create function public.marcar_notificaciones_leidas()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  update public.notificaciones set leida = true
  where perfil_id = (public.perfil_actual()).id and not leida;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke execute on function
  public.notificar_canje_validado(),
  public.notificar_premio_desafio(),
  public.mis_notificaciones(),
  public.notificaciones_sin_leer(),
  public.marcar_notificaciones_leidas()
from public, anon, authenticated;

grant execute on function
  public.mis_notificaciones(),
  public.notificaciones_sin_leer(),
  public.marcar_notificaciones_leidas()
to authenticated;
