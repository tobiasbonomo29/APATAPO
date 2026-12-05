import {
  CLAVES_PARAMETROS,
  fechaChile,
  MAX_DIAS_ATRAS_PLATAFORMA,
  sumarDias,
} from '@apatapo/shared';
import { registrarEvento } from '../lib/observabilidad';
import { supabase } from '../lib/supabase';
import { proveedorSalud } from '../salud';
import type { ResultadoSync } from './tipos';

async function diasAtras(): Promise<number> {
  const { data } = await supabase
    .from('parametros')
    .select('valor')
    .eq('clave', CLAVES_PARAMETROS.diasAtrasPasos)
    .maybeSingle();
  const n = Number(data?.valor ?? 7);
  return Math.min(Number.isFinite(n) ? n : 7, MAX_DIAS_ATRAS_PLATAFORMA);
}

/**
 * Lee los pasos del teléfono y se los envía al servidor, que decide cuántas Patas
 * corresponden. La app nunca calcula ni escribe Patas.
 */
export async function sincronizarPasos(): Promise<ResultadoSync> {
  const hoy = fechaChile(new Date());
  const n = await diasAtras();
  const fechas = Array.from({ length: n + 1 }, (_, i) => sumarDias(hoy, -n + i));

  const dias = await proveedorSalud.leerPasos(fechas);
  const { data, error } = await supabase.rpc('sincronizar_pasos', {
    p_dias: dias.filter((d) => d.pasos > 0),
  });
  if (error) throw error;
  const r = data as ResultadoSync;
  registrarEvento('sync', { dias: dias.length });
  return r;
}
