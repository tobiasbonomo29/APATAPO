-- Programa el aviso de Patas por vencer a media mañana de Chile (pg_cron usa UTC):
-- 13:00 UTC = 10:00 en verano y 09:00 en invierno. Una sola corrida al día basta porque
-- el aviso es semanal e idempotente.
--
-- Esta migración solo aplica en Supabase; los tests (PGlite) la omiten.

select cron.schedule('aviso-patas-por-vencer', '0 13 * * *', $$select public.avisar_patas_por_vencer()$$);
