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

/** Suma (o resta) días a una fecha YYYY-MM-DD. */
export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number) as [number, number, number];
  const f = new Date(Date.UTC(a, m - 1, d + dias));
  return f.toISOString().slice(0, 10);
}

/**
 * Instante en que empieza el día `fecha` en Chile. Maneja los cambios de horario
 * (Chile es UTC-3 en verano y UTC-4 en invierno).
 */
export function inicioDelDiaChile(fecha: string): Date {
  const [a, m, d] = fecha.split('-').map(Number) as [number, number, number];
  // Probamos los dos offsets posibles y nos quedamos con el que cae en ese día a las 00:00.
  for (const offset of [3, 4]) {
    const candidato = new Date(Date.UTC(a, m - 1, d, offset));
    const hora = new Intl.DateTimeFormat('en-GB', {
      timeZone: ZONA_HORARIA,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(candidato);
    if (fechaChile(candidato) === fecha && hora === '00') return candidato;
  }
  // Día del cambio de horario en que la medianoche no existe: el día empieza a la 01:00.
  return new Date(Date.UTC(a, m - 1, d, 4));
}
