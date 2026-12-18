'use server';

import { FOTO_COMERCIO } from '@apatapo/shared';
import type { Route } from 'next';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { horarioDesdeFormulario } from '../../../lib/horario';
import { supabaseServidor } from '../../../lib/supabase/servidor';

/**
 * Acciones del panel de comercios. Cada función de la base verifica que quien llama es
 * dueño (o cajero, para validar) del comercio; acá no hay lógica de negocio.
 */

const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const entero = (f: FormData, k: string) => {
  const n = Number(texto(f, k));
  return Number.isInteger(n) ? n : null;
};
const UUID = /^[0-9a-f-]{36}$/;

function rutaPanel(f: FormData): string {
  const id = texto(f, 'comercio_id');
  const seccion = texto(f, 'seccion');
  if (!UUID.test(id)) return '/panel';
  return /^[a-z]+$/.test(seccion) ? `/panel/${id}/${seccion}` : `/panel/${id}`;
}

function terminar(f: FormData, error?: { code?: string } | null): never {
  const ruta = rutaPanel(f);
  if (error) redirect(`${ruta}?error=${error.code || 'desconocido'}` as Route);
  revalidatePath(ruta);
  redirect(`${ruta}?ok=1` as Route);
}

export type ResultadoValidacion =
  | { estado: 'inicial' }
  | { estado: 'valido'; premio: string; codigo: string }
  | { estado: 'invalido'; motivo?: string; codigo: string }
  | { estado: 'error'; mensaje: string };

/** Valida el código en el mismo lugar (sin recargar), para que el cajero responda rápido. */
export async function validarCodigo(
  _previo: ResultadoValidacion,
  f: FormData,
): Promise<ResultadoValidacion> {
  const codigo = texto(f, 'codigo');
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc('validar_canje', {
    p_comercio_id: texto(f, 'comercio_id'),
    p_codigo: codigo,
  });
  if (error) return { estado: 'error', mensaje: error.code ?? 'desconocido' };
  const r = data as { valido: boolean; premio?: string; motivo?: string };
  return r.valido
    ? { estado: 'valido', premio: r.premio ?? '', codigo }
    : { estado: 'invalido', codigo, ...(r.motivo ? { motivo: r.motivo } : {}) };
}

export async function guardarPremio(f: FormData) {
  const supabase = await supabaseServidor();
  const { error } = await supabase.rpc('guardar_premio', {
    p_comercio_id: texto(f, 'comercio_id'),
    p_premio_id: texto(f, 'premio_id') || null,
    p_titulo: texto(f, 'titulo'),
    p_descripcion: texto(f, 'descripcion'),
    p_precio_patas: entero(f, 'precio'),
    p_cupo_diario: entero(f, 'cupo'),
    p_activo: f.get('activo') === 'on',
  });
  terminar(f, error);
}

export async function guardarHorario(f: FormData) {
  const supabase = await supabaseServidor();
  const { error } = await supabase.rpc('actualizar_horario_comercio', {
    p_comercio_id: texto(f, 'comercio_id'),
    p_horario: horarioDesdeFormulario(f),
  });
  terminar(f, error);
}

/**
 * Sube la foto del local a Storage con la sesión del dueño (las políticas del bucket
 * verifican que sea dueño) y después guarda la ruta. Si guardar falla, borra el archivo
 * recién subido; si funciona, borra la foto anterior.
 */
export async function subirFoto(f: FormData) {
  const comercioId = texto(f, 'comercio_id');
  const archivo = f.get('foto');
  const extension = archivo instanceof File ? FOTO_COMERCIO.extensiones[archivo.type] : undefined;
  if (
    !UUID.test(comercioId) ||
    !(archivo instanceof File) ||
    !extension ||
    archivo.size === 0 ||
    archivo.size > FOTO_COMERCIO.maxBytes
  ) {
    terminar(f, { code: 'AP020' });
  }

  const supabase = await supabaseServidor();
  const ruta = `${comercioId}/${randomUUID()}.${extension}`;
  const subida = await supabase.storage
    .from(FOTO_COMERCIO.bucket)
    .upload(ruta, archivo, { contentType: archivo.type, cacheControl: '31536000' });
  if (subida.error) terminar(f, { code: 'desconocido' });

  const { data: anterior, error } = await supabase.rpc('actualizar_foto_comercio', {
    p_comercio_id: comercioId,
    p_ruta: ruta,
  });
  await borrarFoto(supabase, error ? ruta : (anterior as string | null));
  terminar(f, error);
}

export async function quitarFoto(f: FormData) {
  const supabase = await supabaseServidor();
  const { data: anterior, error } = await supabase.rpc('actualizar_foto_comercio', {
    p_comercio_id: texto(f, 'comercio_id'),
    p_ruta: null,
  });
  if (!error) await borrarFoto(supabase, anterior as string | null);
  terminar(f, error);
}

/** Borra un archivo del bucket. Si falla, queda huérfano pero no afecta al comercio. */
async function borrarFoto(
  supabase: Awaited<ReturnType<typeof supabaseServidor>>,
  ruta: string | null,
) {
  if (ruta && !/^https?:\/\//.test(ruta)) {
    await supabase.storage.from(FOTO_COMERCIO.bucket).remove([ruta]);
  }
}

export async function invitarCajero(f: FormData) {
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.functions.invoke('invitar-cajero', {
    body: { comercio_id: texto(f, 'comercio_id'), correo: texto(f, 'correo') },
  });
  if (error) {
    // La función responde { code } en los errores de negocio.
    const cuerpo = (await (error as { context?: Response }).context
      ?.json?.()
      .catch(() => null)) as {
      code?: string;
    } | null;
    terminar(f, { code: cuerpo?.code ?? 'desconocido' });
  }
  terminar(f, (data as { ok?: boolean })?.ok ? null : { code: 'desconocido' });
}

export async function quitarCajero(f: FormData) {
  const supabase = await supabaseServidor();
  const { error } = await supabase.rpc('quitar_cajero', {
    p_comercio_id: texto(f, 'comercio_id'),
    p_user_id: texto(f, 'user_id'),
  });
  terminar(f, error);
}
