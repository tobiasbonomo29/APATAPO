import { mensajeDeError, textos } from '@apatapo/shared';
import { supabaseServidor } from './supabase/servidor';

export type Params = Promise<Record<string, string | string[] | undefined>>;

/** Primer valor de un parámetro de búsqueda, sin espacios; null si está vacío. */
export function valor(sp: Record<string, string | string[] | undefined>, clave: string) {
  const v = sp[clave];
  const s = (Array.isArray(v) ? v[0] : v)?.trim();
  return s ? s : null;
}

/** Llama una función de la base desde un Server Component. El rol se verifica en la base. */
export async function leer<T>(funcion: string, args?: Record<string, unknown>): Promise<T> {
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc(funcion, args);
  if (error) throw new Error(mensajeDeError(error.code));
  return data as T;
}

/** Mensaje de resultado de la última acción (?ok=1 o ?error=CODIGO). */
export function resultado(sp: Record<string, string | string[] | undefined>) {
  const error = valor(sp, 'error');
  if (error) return { tipo: 'error' as const, texto: mensajeDeError(error) };
  if (valor(sp, 'ok')) return { tipo: 'ok' as const, texto: textos.web.admin.guardado };
  return null;
}

export const fecha = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString('es-CL', {
        timeZone: 'America/Santiago',
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '—';

export const numero = (n: number) => n.toLocaleString('es-CL');
