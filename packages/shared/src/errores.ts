import { textos } from './textos/es-CL';

/**
 * Códigos de error de negocio que devuelven las funciones de Postgres (SQLSTATE con
 * prefijo AP). La app traduce el código, nunca el mensaje.
 */
export const CODIGOS_ERROR = {
  AP001: 'menor_de_edad',
  AP002: 'datos_invalidos',
  AP003: 'cuenta_bloqueada',
  AP004: 'no_autenticado',
  AP005: 'onboarding_incompleto',
} as const;

export type ErrorNegocio = (typeof CODIGOS_ERROR)[keyof typeof CODIGOS_ERROR];

export function errorDeNegocio(codigo: string | undefined | null): ErrorNegocio | null {
  return codigo && codigo in CODIGOS_ERROR
    ? CODIGOS_ERROR[codigo as keyof typeof CODIGOS_ERROR]
    : null;
}

/** Texto para mostrar a la persona a partir del código de error de Postgres. */
export function mensajeDeError(codigo: string | undefined | null): string {
  const error = errorDeNegocio(codigo);
  return error ? textos.errores[error] : textos.general.errorInesperado;
}
