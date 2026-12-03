import { fechaChile } from '../fechas';

/** Un registro de pasos tal como lo entrega la plataforma (Health Connect). */
export type RegistroPasos = {
  inicio: Date;
  pasos: number;
  /** App que escribió el dato (p. ej. com.google.android.apps.fitness). */
  origen: string;
  /** true si la persona lo ingresó a mano. */
  manual: boolean;
};

/** Total de un día listo para enviar a `sincronizar_pasos`. */
export type PasosDelDia = { fecha: string; pasos: number; fuente: string };

/**
 * Agrupa registros sueltos en totales por día calendario de Chile.
 *
 * - Descarta los registros ingresados a mano (antifraude).
 * - Si varias apps registraron pasos el mismo día (p. ej. Google Fit y Samsung Health
 *   contando lo mismo), se queda con la app que más pasos tenga en vez de sumarlas, para
 *   no contar dos veces la misma caminata.
 * - Cada registro se asigna al día en que empezó.
 */
export function agruparPasosPorDia(registros: readonly RegistroPasos[]): PasosDelDia[] {
  const porDiaYOrigen = new Map<string, Map<string, number>>();

  for (const r of registros) {
    if (r.manual || !Number.isFinite(r.pasos) || r.pasos <= 0) continue;
    const fecha = fechaChile(r.inicio);
    const origenes = porDiaYOrigen.get(fecha) ?? new Map<string, number>();
    origenes.set(r.origen, (origenes.get(r.origen) ?? 0) + Math.round(r.pasos));
    porDiaYOrigen.set(fecha, origenes);
  }

  return [...porDiaYOrigen.entries()]
    .map(([fecha, origenes]) => {
      const [fuente, pasos] = [...origenes.entries()].sort((a, b) => b[1] - a[1])[0]!;
      return { fecha, pasos, fuente };
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Completa con 0 los días sin datos entre `desde` y `hasta` (YYYY-MM-DD, inclusive). */
export function completarDias(
  dias: readonly PasosDelDia[],
  fechas: readonly string[],
  fuente: string,
): PasosDelDia[] {
  const porFecha = new Map(dias.map((d) => [d.fecha, d]));
  return fechas.map((fecha) => porFecha.get(fecha) ?? { fecha, pasos: 0, fuente });
}
