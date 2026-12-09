import { createClient } from '@supabase/supabase-js';
import { entorno } from './entorno';

/** Reglas del programa que muestra el sitio público. Vienen de `parametros` (públicos). */
export type Reglas = {
  pasosPorPata: number;
  topeDiario: number;
  rachaDias: number;
  rachaPasos: number;
  rachaBono: number;
  vencimientoDias: number;
  frecuenciaCanjeDias: number;
  codigoMinutos: number;
};

const REVALIDAR_SEGUNDOS = 3600;

/**
 * Lee los parámetros públicos sin sesión (función `parametros_publicos`). Se cachea una
 * hora: un cambio desde el backoffice se ve en el sitio a más tardar en ese plazo.
 * Si la base no responde, devuelve null y el sitio muestra las reglas sin cifras.
 */
export async function leerReglas(): Promise<Reglas | null> {
  try {
    const supabase = createClient(entorno.supabaseUrl, entorno.supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (url, init) => fetch(url, { ...init, next: { revalidate: REVALIDAR_SEGUNDOS } }),
      },
    });
    const { data, error } = await supabase.rpc('parametros_publicos');
    if (error || !data) return null;
    const p = data as Record<string, unknown>;
    const n = (clave: string) => {
      const v = Number(p[clave]);
      if (!Number.isFinite(v)) throw new Error(clave);
      return v;
    };
    return {
      pasosPorPata: n('pasos_por_pata'),
      topeDiario: n('tope_diario_patas'),
      rachaDias: n('racha_dias'),
      rachaPasos: n('racha_pasos_minimos'),
      rachaBono: n('racha_bono_patas'),
      vencimientoDias: n('vencimiento_dias'),
      frecuenciaCanjeDias: n('frecuencia_canje_dias'),
      codigoMinutos: Math.max(1, Math.round(n('codigo_vigencia_segundos') / 60)),
    };
  } catch {
    return null;
  }
}
