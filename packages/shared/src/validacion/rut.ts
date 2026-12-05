/**
 * RUT chileno. Se guarda normalizado como 12345678-K (sin puntos, DV en mayúscula).
 * La base vuelve a validar con public.rut_valido.
 */
export function normalizarRut(entrada: string): string | null {
  const limpio = entrada.replace(/[.\s-]/g, '').toUpperCase();
  if (!/^\d{7,8}[\dK]$/.test(limpio)) return null;
  const rut = `${limpio.slice(0, -1)}-${limpio.slice(-1)}`;
  return rutValido(rut) ? rut : null;
}

export function rutValido(rut: string): boolean {
  const m = /^(\d{7,8})-([\dK])$/.exec(rut);
  if (!m) return false;
  const [, cuerpo, dv] = m as unknown as [string, string, string];
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  const esperado = resto === 11 ? '0' : resto === 10 ? 'K' : String(resto);
  return dv === esperado;
}
