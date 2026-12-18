import { registrarEvento } from '../lib/observabilidad';
import { supabase } from '../lib/supabase';
import type { Categoria, CodigoCanje, ComercioResumen, FichaComercio } from './tipos';

export async function comerciosCercanos(
  lat: number,
  lng: number,
  categoria: Categoria | null,
  radioM = 5000,
): Promise<ComercioResumen[]> {
  const { data, error } = await supabase.rpc('comercios_cercanos', {
    p_lat: lat,
    p_lng: lng,
    p_radio_m: radioM,
    p_categoria: categoria,
  });
  if (error) throw error;
  return (data ?? []) as ComercioResumen[];
}

export async function comerciosPorComuna(
  comuna: string,
  categoria: Categoria | null,
): Promise<ComercioResumen[]> {
  const { data, error } = await supabase.rpc('comercios_por_comuna', {
    p_comuna: comuna,
    p_categoria: categoria,
  });
  if (error) throw error;
  return (data ?? []) as ComercioResumen[];
}

export async function fichaComercio(id: string): Promise<FichaComercio> {
  const { data, error } = await supabase.rpc('ficha_comercio', { p_comercio_id: id });
  if (error) throw error;
  return data as FichaComercio;
}

export async function generarCodigo(premioId: string): Promise<CodigoCanje> {
  const { data, error } = await supabase.rpc('generar_codigo_canje', { p_premio_id: premioId });
  if (error) throw error;
  registrarEvento('canje_iniciado', { premio_id: premioId });
  return data as CodigoCanje;
}

export async function cancelarCanje(canjeId: string): Promise<void> {
  const { error } = await supabase.rpc('cancelar_canje', { p_canje_id: canjeId });
  if (error) throw error;
}

export async function estadoCanje(canjeId: string): Promise<CodigoCanje['estado'] | null> {
  const { data } = await supabase.from('canjes').select('estado').eq('id', canjeId).maybeSingle();
  return (data?.estado as CodigoCanje['estado'] | undefined) ?? null;
}

/**
 * Código pendiente y vigente de la persona, o null. Sirve para volver al código si la
 * persona salió de la pantalla sin cancelarlo: generar_codigo_canje devuelve el código
 * existente cuando se pide para el mismo premio, sin crear uno nuevo.
 */
export async function codigoActivo(): Promise<{ codigo: CodigoCanje; premioId: string } | null> {
  const { data: sesion } = await supabase.auth.getSession();
  const userId = sesion.session?.user.id;
  if (!userId) return null;
  const { data, error } = await supabase
    .from('canjes')
    .select('premio_id')
    .eq('perfil_id', userId)
    .eq('estado', 'pendiente')
    .gt('expira_en', new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const premioId = data.premio_id as string;
  const r = await supabase.rpc('generar_codigo_canje', { p_premio_id: premioId });
  if (r.error) throw r.error;
  return { codigo: r.data as CodigoCanje, premioId };
}
