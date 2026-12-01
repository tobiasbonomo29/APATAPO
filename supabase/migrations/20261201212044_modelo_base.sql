-- Modelo base del Hito 1: perfiles, parametros, pasos_diarios y movimientos_patas.
--
-- Principios (CLAUDE.md, secciones 4, 5 y 7):
--   * RLS activado en todas las tablas. La app solo LEE sus propios datos; toda escritura
--     pasa por funciones de servidor (security definer) o por la service role.
--   * No existe un campo de saldo: el saldo es la suma de movimientos_patas.
--   * Los valores de negocio viven en parametros, nunca hardcodeados.

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------

create type public.estado_perfil as enum ('activo', 'en_revision', 'bloqueado');
create type public.tipo_movimiento as enum ('ganada', 'bono_racha', 'gastada', 'vencida', 'ajuste');
create type public.origen_movimiento as enum ('pasos', 'canje', 'desafio');

-- ---------------------------------------------------------------------------
-- perfiles
-- ---------------------------------------------------------------------------

create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text,
  comuna text,
  celular text,
  celular_verificado boolean not null default false,
  device_id text,
  fecha_nacimiento date,
  estado public.estado_perfil not null default 'activo',
  creado_en timestamptz not null default now()
);

comment on table public.perfiles is 'Una fila por persona usuaria de la app (id = auth.users.id).';
comment on column public.perfiles.celular_verificado is
  'true si entró con celular (OTP) o verificó el celular antes del primer canje.';

-- Crea el perfil al registrarse. Quien entra con celular ya queda verificado.
create function public.crear_perfil_al_registrarse()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, celular, celular_verificado)
  values (new.id, new.phone, new.phone_confirmed_at is not null);
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil_al_registrarse();

-- ---------------------------------------------------------------------------
-- parametros
-- ---------------------------------------------------------------------------

create table public.parametros (
  clave text primary key,
  valor jsonb not null,
  descripcion text not null,
  publico boolean not null default false,
  actualizado_por uuid references auth.users (id) on delete set null,
  actualizado_en timestamptz not null default now(),
  -- Health Connect no permite leer más de 30 días hacia atrás.
  constraint dias_atras_pasos_maximo_30 check (
    clave <> 'dias_atras_pasos' or ((valor #>> '{}')::int between 0 and 30)
  )
);

comment on table public.parametros is
  'Reglas de negocio editables desde el backoffice. Las claves están en packages/shared.';
comment on column public.parametros.publico is
  'Si es true, la app puede leerlo. Los umbrales de antifraude nunca son públicos.';

insert into public.parametros (clave, valor, descripcion, publico) values
  ('pasos_por_pata', '1000', 'Pasos necesarios para ganar 1 Pata (redondeo hacia abajo).', true),
  ('tope_diario_patas', '15', 'Máximo de Patas por pasos en un día.', true),
  ('meta_diaria_pasos', '10000', 'Meta diaria de pasos (solo visual).', true),
  ('dias_atras_pasos', '7', 'Días hacia atrás que se aceptan al sincronizar pasos (máximo 30).', false),
  ('limitar_pasos_desde_registro', 'true',
    'Si es true, no se aceptan pasos de días anteriores a la fecha de registro.', false),
  ('pasos_dia_sospechoso', '40000', 'Pasos en un día a partir de los cuales se marca para revisión.', false);

-- ---------------------------------------------------------------------------
-- pasos_diarios
-- ---------------------------------------------------------------------------

create table public.pasos_diarios (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  fecha date not null,
  pasos integer not null check (pasos >= 0),
  fuente text not null,
  patas_otorgadas integer not null default 0 check (patas_otorgadas >= 0),
  sospechoso boolean not null default false,
  sincronizado_en timestamptz not null default now(),
  unique (perfil_id, fecha)
);

comment on table public.pasos_diarios is
  'Total de pasos por persona y día calendario de Chile. Solo lo escribe sincronizar_pasos.';
comment on column public.pasos_diarios.fecha is 'Día calendario en America/Santiago.';

-- ---------------------------------------------------------------------------
-- movimientos_patas (libro contable, solo se agrega)
-- ---------------------------------------------------------------------------

create table public.movimientos_patas (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null references public.perfiles (id) on delete cascade,
  tipo public.tipo_movimiento not null,
  cantidad integer not null,
  origen public.origen_movimiento,
  referencia_id uuid,
  motivo text,
  vence_el date,
  creado_en timestamptz not null default now(),
  constraint signo_segun_tipo check (
    case tipo
      when 'ganada' then cantidad > 0
      when 'bono_racha' then cantidad > 0
      when 'gastada' then cantidad < 0
      when 'vencida' then cantidad < 0
      when 'ajuste' then cantidad <> 0
    end
  ),
  constraint ajuste_con_motivo check (tipo <> 'ajuste' or nullif(trim(motivo), '') is not null),
  constraint ganancia_con_vencimiento check (tipo not in ('ganada', 'bono_racha') or vence_el is not null)
);

comment on table public.movimientos_patas is
  'Libro de Patas. El saldo es la suma de cantidad. Nunca se edita ni se borra una fila.';

create index movimientos_patas_perfil_idx on public.movimientos_patas (perfil_id, creado_en);

-- El libro es inmutable: se bloquean UPDATE y DELETE directos. Solo se permite el borrado en
-- cascada al eliminar la cuenta (en ese caso el trigger corre anidado: pg_trigger_depth() > 1).
create function public.bloquear_cambios_en_libro()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old;
  end if;
  raise exception 'movimientos_patas es de solo agregar: registre un movimiento de ajuste con motivo'
    using errcode = 'P0001';
end;
$$;

create trigger libro_inmutable
  before update or delete on public.movimientos_patas
  for each row execute function public.bloquear_cambios_en_libro();

-- Saldo calculado. security_invoker: respeta el RLS de quien consulta.
create view public.saldos
with (security_invoker = true) as
select perfil_id, coalesce(sum(cantidad), 0)::integer as saldo
from public.movimientos_patas
group by perfil_id;

-- ---------------------------------------------------------------------------
-- Permisos y RLS
-- ---------------------------------------------------------------------------

alter table public.perfiles enable row level security;
alter table public.parametros enable row level security;
alter table public.pasos_diarios enable row level security;
alter table public.movimientos_patas enable row level security;

-- La app nunca escribe directo en estas tablas.
revoke all on public.perfiles, public.parametros, public.pasos_diarios, public.movimientos_patas,
  public.saldos from anon, authenticated;
grant select on public.perfiles, public.parametros, public.pasos_diarios, public.movimientos_patas,
  public.saldos to authenticated;

create policy "perfil propio" on public.perfiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "parametros publicos" on public.parametros
  for select to authenticated using (publico);

create policy "pasos propios" on public.pasos_diarios
  for select to authenticated using ((select auth.uid()) = perfil_id);

create policy "movimientos propios" on public.movimientos_patas
  for select to authenticated using ((select auth.uid()) = perfil_id);

revoke execute on function public.crear_perfil_al_registrarse() from public, anon, authenticated;
revoke execute on function public.bloquear_cambios_en_libro() from public, anon, authenticated;
