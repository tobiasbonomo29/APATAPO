'use server';

import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { supabaseServidor } from '../../lib/supabase/servidor';

/** Solo se aceptan destinos internos, para no redirigir a sitios externos. */
function destinoSeguro(valor: FormDataEntryValue | null): string {
  const s = typeof valor === 'string' ? valor : '';
  return /^\/(admin|panel)(\/[\w-]*)*$/.test(s) ? s : '/admin';
}

export async function ingresar(formulario: FormData) {
  const supabase = await supabaseServidor();
  const siguiente = destinoSeguro(formulario.get('siguiente'));
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formulario.get('correo') ?? ''),
    password: String(formulario.get('clave') ?? ''),
  });
  if (error) {
    redirect(`/ingresar?error=1&siguiente=${encodeURIComponent(siguiente)}` as Route);
  }
  redirect(siguiente as Route);
}

export async function salir() {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut();
  redirect('/ingresar');
}
