// SOLO EN LA COPIA DE CAPTURAS: pasos simulados en web.
import { proveedorSimulado } from './simulado';
import type { ProveedorSalud } from './tipos';

let concedido = true;
export const proveedorSalud: ProveedorSalud = {
  ...proveedorSimulado,
  estadoPermiso: async () => (concedido ? 'concedido' : 'sin_preguntar'),
  solicitarPermiso: async () => {
    concedido = true;
    return 'concedido';
  },
};

export const URL_HEALTH_CONNECT =
  'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';
