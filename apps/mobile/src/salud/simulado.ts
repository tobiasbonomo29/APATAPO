import type { ProveedorSalud } from './tipos';

/** Pasos estables por fecha (mismo día, mismo valor) para que la demo no salte al recargar. */
function pasosDeDemo(fecha: string): number {
  let h = 0;
  for (const c of fecha) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return 3_000 + (h % 9_000);
}

/**
 * Proveedor de pasos falso, solo para Expo Go: no hay acceso a HealthKit ni a Health Connect.
 * La fuente `simulado` deja los registros identificados en la base de staging.
 */
export const proveedorSimulado: ProveedorSalud = {
  fuente: 'simulado',
  async disponibilidad() {
    return 'disponible';
  },
  async estadoPermiso() {
    return 'concedido';
  },
  async solicitarPermiso() {
    return 'concedido';
  },
  async leerPasos(fechas) {
    return fechas.map((fecha) => ({ fecha, pasos: pasosDeDemo(fecha), fuente: 'simulado' }));
  },
  async abrirConfiguracion() {},
};
