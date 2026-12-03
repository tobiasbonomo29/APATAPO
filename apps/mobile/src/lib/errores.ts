import { mensajeDeError } from '@apatapo/shared';

/** Convierte cualquier error (Postgres, Auth, red) en un texto para la persona. */
export function textoDeError(error: unknown): string {
  const codigo =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : null;
  return mensajeDeError(codigo);
}
