/**
 * Celulares chilenos: +56 9 XXXX XXXX. Restringir a números móviles de Chile es también
 * una defensa contra el SMS pumping (envíos a números premium de otros países).
 */
const CELULAR_CL = /^\+569\d{8}$/;

/** Normaliza lo que escribe la persona ("9 1234 5678", "+56 9 1234-5678", "912345678"). */
export function normalizarCelular(entrada: string): string | null {
  let digitos = entrada.replace(/[^\d]/g, '');
  if (digitos.startsWith('56')) digitos = digitos.slice(2);
  const candidato = `+56${digitos}`;
  return CELULAR_CL.test(candidato) ? candidato : null;
}

export function esCelularChileno(e164: string): boolean {
  return CELULAR_CL.test(e164);
}
