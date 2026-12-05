'use server';

import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { supabaseServidor } from '../../lib/supabase/servidor';

/** Solo se aceptan destinos internos, para no redirigir a sitios externos. */
function destinoSeguro(valor: FormDataEntryValue | null): string {
  const s = typeof valor === 'string' ? valor : '';
  return /^\/(admin|panel)(\/[\w-]*)*$/.test(s) ? s : '/panel';
}

const correoDe = (f: FormData) =>
  String(f.get('correo') ?? '')
    .trim()
    .toLowerCase();

function volver(params: Record<string, string>): never {
  redirect(`/ingresar?${new URLSearchParams(params)}` as Route);
}

/** Backoffice: correo y contraseña. */
export async function ingresar(formulario: FormData) {
  const supabase = await supabaseServidor();
  const siguiente = destinoSeguro(formulario.get('siguiente'));
  const { error } = await supabase.auth.signInWithPassword({
    email: correoDe(formulario),
    password: String(formulario.get('clave') ?? ''),
  });
  if (error) volver({ error: 'clave', siguiente, modo: 'clave' });
  redirect(siguiente as Route);
}

/**
 * Panel de comercios: código de 6 dígitos por correo. Solo se crea la cuenta si viene del
 * registro de comercio (nuevo=1); los cajeros ya existen porque los invita el dueño.
 */
export async function enviarCodigo(formulario: FormData) {
  const supabase = await supabaseServidor();
  const siguiente = destinoSeguro(formulario.get('siguiente'));
  const correo = correoDe(formulario);
  const nuevo = formulario.get('nuevo') === '1' && siguiente === '/panel/registro';
  const { error } = await supabase.auth.signInWithOtp({
    email: correo,
    options: { shouldCreateUser: nuevo },
  });
  // Sin cuenta y sin registro: se responde igual que si se hubiera enviado, para no revelar
  // qué correos están registrados.
  if (error && error.code !== 'otp_disabled' && error.status !== 422 && error.status !== 400) {
    volver({ error: 'envio', siguiente, ...(nuevo ? { nuevo: '1' } : {}) });
  }
  volver({ paso: 'codigo', correo, siguiente, ...(nuevo ? { nuevo: '1' } : {}) });
}

export async function verificarCodigo(formulario: FormData) {
  const supabase = await supabaseServidor();
  const siguiente = destinoSeguro(formulario.get('siguiente'));
  const correo = correoDe(formulario);
  const { error } = await supabase.auth.verifyOtp({
    email: correo,
    token: String(formulario.get('codigo') ?? '').trim(),
    type: 'email',
  });
  if (error) volver({ paso: 'codigo', correo, siguiente, error: 'codigo' });
  redirect(siguiente as Route);
}

export async function salir() {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut();
  redirect('/ingresar');
}
