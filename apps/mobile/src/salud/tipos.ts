import type { PasosDelDia } from '@apatapo/shared';

export type Disponibilidad =
  | 'disponible'
  /** Android: falta instalar o actualizar Health Connect. */
  | 'requiere_health_connect'
  | 'no_disponible';

export type EstadoPermiso = 'concedido' | 'denegado' | 'sin_preguntar' | 'desconocido';

export interface ProveedorSalud {
  /** Nombre de la fuente que se guarda en pasos_diarios.fuente. */
  readonly fuente: string;
  disponibilidad(): Promise<Disponibilidad>;
  /**
   * Estado del permiso de lectura de pasos. En iOS, HealthKit no informa si la lectura fue
   * denegada (privacidad): solo se sabe si ya se preguntó.
   */
  estadoPermiso(): Promise<EstadoPermiso>;
  solicitarPermiso(): Promise<EstadoPermiso>;
  /** Totales por día de Chile para las fechas pedidas (YYYY-MM-DD), sin pasos manuales. */
  leerPasos(fechas: readonly string[]): Promise<PasosDelDia[]>;
  abrirConfiguracion(): Promise<void>;
}
