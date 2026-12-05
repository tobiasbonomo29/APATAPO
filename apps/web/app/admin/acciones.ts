'use server';

import type { Route } from 'next';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServidor } from '../../lib/supabase/servidor';

/**
 * Acciones del backoffice. Cada una llama una función admin_* de la base, que verifica el
 * rol y deja auditoría; acá no hay lógica de negocio. Vuelve a la página de origen con
 * ?ok=1 o ?error=CODIGO.
 */

function volverA(f: FormData): string {
  const v = String(f.get('volver') ?? '/admin');
  return /^\/admin(\/[\w-]*)*(\?[\w=&%.+-]*)?$/.test(v) ? v : '/admin';
}

function conParametro(ruta: string, clave: string, valor: string): Route {
  const [base, query = ''] = ruta.split('?');
  const p = new URLSearchParams(query);
  p.delete('ok');
  p.delete('error');
  p.set(clave, valor);
  return `${base}?${p.toString()}` as Route;
}

async function ejecutar(f: FormData, funcion: string, args: Record<string, unknown>) {
  const supabase = await supabaseServidor();
  const { error } = await supabase.rpc(funcion, args);
  const ruta = volverA(f);
  if (error) redirect(conParametro(ruta, 'error', error.code || 'desconocido'));
  revalidatePath('/admin', 'layout');
  redirect(conParametro(ruta, 'ok', '1'));
}

const texto = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const entero = (f: FormData, k: string) => {
  const n = Number(texto(f, k).replace(/\./g, ''));
  return Number.isInteger(n) ? n : null;
};

export async function actualizarComercio(f: FormData) {
  await ejecutar(f, 'admin_actualizar_comercio', {
    p_comercio_id: texto(f, 'id'),
    p_estado: texto(f, 'estado') || null,
    p_categoria: texto(f, 'categoria') || null,
  });
}

export async function crearDesafio(f: FormData) {
  await ejecutar(f, 'admin_guardar_desafio', {
    p_id: null,
    p_marca: texto(f, 'marca'),
    p_titulo: texto(f, 'titulo'),
    p_descripcion: texto(f, 'descripcion'),
    p_meta_pasos: entero(f, 'meta'),
    p_aporte_minimo: entero(f, 'aporte'),
    p_inicio: texto(f, 'inicio') || null,
    p_fin: texto(f, 'fin') || null,
    p_premio: texto(f, 'premio'),
    p_requiere_meta: f.get('requiere_meta') === 'on',
  });
}

export async function activarDesafio(f: FormData) {
  await ejecutar(f, 'admin_activar_desafio', { p_id: texto(f, 'id') });
}

export async function cerrarDesafio(f: FormData) {
  await ejecutar(f, 'admin_cerrar_desafio', { p_id: texto(f, 'id') });
}

export async function revisarAlerta(f: FormData) {
  await ejecutar(f, 'admin_revisar_alerta', { p_id: texto(f, 'id') });
}

export async function cambiarEstadoPerfil(f: FormData) {
  await ejecutar(f, 'admin_cambiar_estado_perfil', {
    p_perfil_id: texto(f, 'id'),
    p_estado: texto(f, 'estado'),
  });
}

export async function ajustarPatas(f: FormData) {
  await ejecutar(f, 'admin_ajustar_patas', {
    p_perfil_id: texto(f, 'id'),
    p_cantidad: entero(f, 'cantidad'),
    p_motivo: texto(f, 'motivo'),
  });
}

export async function actualizarParametro(f: FormData) {
  const tipo = texto(f, 'tipo');
  const crudo = texto(f, 'valor');
  const valor = tipo === 'boolean' ? crudo === 'true' : tipo === 'number' ? Number(crudo) : crudo;
  await ejecutar(f, 'admin_actualizar_parametro', { p_clave: texto(f, 'clave'), p_valor: valor });
}
