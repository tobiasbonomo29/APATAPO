import { ZONA_HORARIA } from './constantes/zona-horaria';

const formateador = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Devuelve la fecha calendario en Chile (America/Santiago) de un instante, en formato
 * YYYY-MM-DD. Es la clave de día que usan `pasos_diarios` y todos los cálculos diarios.
 */
export function fechaChile(instante: Date): string {
  const partes = formateador.formatToParts(instante);
  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((p) => p.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}
