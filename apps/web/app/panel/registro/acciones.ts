'use server';

import { normalizarRut } from '@apatapo/shared';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { geocodificar } from '../../../lib/geocodificar';
import { horarioDesdeFormulario } from '../../../lib/horario';
import { supabaseServidor } from '../../../lib/supabase/servidor';

const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

function error(codigo: string): never {
  redirect(`/panel/registro?error=${codigo}` as Route);
}

export async function registrarComercio(f: FormData) {
  const rut = normalizarRut(texto(f, 'rut'));
  if (!rut) error('rut');
  const direccion = texto(f, 'direccion');
  const comuna = texto(f, 'comuna');

  const ubicacion = await geocodificar(direccion, comuna);
  if (ubicacion === 'no_encontrada') error('direccion');
  if (ubicacion === 'no_disponible') error('geocodificacion');

  const supabase = await supabaseServidor();
  const { data, error: e } = await supabase.rpc('registrar_comercio', {
    p_nombre: texto(f, 'nombre'),
    p_rut: rut,
    p_direccion: direccion,
    p_comuna: comuna,
    p_lat: ubicacion.lat,
    p_lng: ubicacion.lng,
    p_categoria: texto(f, 'categoria') || 'otro',
    p_horario: horarioDesdeFormulario(f),
  });
  if (e) error(e.code || 'desconocido');
  redirect(`/panel/${data as string}` as Route);
}
