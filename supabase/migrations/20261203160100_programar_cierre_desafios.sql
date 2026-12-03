-- Cierra los desafíos vencidos todos los días, junto con el cierre diario (ver
-- 20261203152649_programar_cierre_diario.sql). Solo aplica en Supabase.

select cron.schedule('cierre-desafios-verano', '10 3 * * *', $$select public.cerrar_desafios_vencidos()$$);
select cron.schedule('cierre-desafios-invierno', '10 4 * * *', $$select public.cerrar_desafios_vencidos()$$);
