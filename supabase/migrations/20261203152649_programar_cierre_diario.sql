-- Programa el cierre diario con pg_cron (Supabase). pg_cron usa UTC: se programa a las
-- 00:05 de Chile tanto en horario de verano (UTC-3) como de invierno (UTC-4). La corrida
-- que no coincide con la medianoche es inofensiva porque cierre_diario es idempotente.
--
-- Esta migración solo aplica en Supabase; los tests (PGlite) la omiten.

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('cierre-diario-verano', '5 3 * * *', $$select public.cierre_diario()$$);
select cron.schedule('cierre-diario-invierno', '5 4 * * *', $$select public.cierre_diario()$$);
