-- Envío push de cada notificación nueva: un trigger llama a la Edge Function enviar-push
-- con pg_net (asíncrono, no bloquea la transacción que creó el aviso).
--
-- La URL y el secreto se leen de Supabase Vault, uno por entorno, y no viven en el repo:
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1/enviar-push', 'url_enviar_push');
--   select vault.create_secret('<mismo valor que PUSH_WEBHOOK_SECRET>', 'secreto_enviar_push');
-- Si no están cargados, el aviso queda solo dentro de la app.
--
-- Esta migración solo aplica en Supabase (pg_net y Vault); los tests (PGlite) la omiten.

create extension if not exists pg_net with schema extensions;

create function public.enviar_push_notificacion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secreto text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'url_enviar_push';
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'secreto_enviar_push';
  if v_url is null or v_secreto is null then
    return new;
  end if;

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('notificacion_id', new.id),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secreto
    ),
    timeout_milliseconds := 5000
  );
  return new;
end;
$$;

revoke execute on function public.enviar_push_notificacion() from public, anon, authenticated;

create trigger notificaciones_enviar_push
  after insert on public.notificaciones
  for each row execute function public.enviar_push_notificacion();
