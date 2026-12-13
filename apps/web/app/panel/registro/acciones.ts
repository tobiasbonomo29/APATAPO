'use server';

import { normalizarRut } from '@apatapo/shared';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { geocodificar } from '../../../lib/geocodificar';
import { horarioDesdeFormulario, type Horario } from '../../../lib/horario';
import { supabaseServidor } from '../../../lib/supabase/servidor';

const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

const CAMPOS = ['nombre', 'rut', 'direccion', 'comuna', 'categoria'] as const;

export type EstadoRegistro = {
  error: string | null;
  /** Lo que el comercio escribió, para no perderlo cuando algo falla. */
  valores: Partial<Record<(typeof CAMPOS)[number], string>>;
  horario?: Horario;
  intento: number;
};

export async function registrarComercio(
  previo: EstadoRegistro,
  f: FormData,
): Promise<EstadoRegistro> {
  const fallo = (error: string): EstadoRegistro => ({
    error,
    valores: Object.fromEntries(CAMPOS.map((c) => [c, texto(f, c)])),
    horario: horarioDesdeFormulario(f),
    intento: previo.intento + 1,
  });

  const rut = normalizarRut(texto(f, 'rut'));
  if (!rut) return fallo('rut');
  const direccion = texto(f, 'direccion');
  const comuna = texto(f, 'comuna');

  const ubicacion = await geocodificar(direccion, comuna);
  if (ubicacion === 'no_encontrada') return fallo('direccion');
  if (ubicacion === 'no_disponible') return fallo('geocodificacion');

  const supabase = await supabaseServidor();
  const { data, error } = await supabase.rpc('registrar_comercio', {
    p_nombre: texto(f, 'nombre'),
    p_rut: rut,
    p_direccion: direccion,
    p_comuna: comuna,
    p_lat: ubicacion.lat,
    p_lng: ubicacion.lng,
    p_categoria: texto(f, 'categoria') || 'otro',
    p_horario: horarioDesdeFormulario(f),
  });
  if (error) return fallo(error.code || 'desconocido');
  redirect(`/panel/${data as string}` as Route);
}
