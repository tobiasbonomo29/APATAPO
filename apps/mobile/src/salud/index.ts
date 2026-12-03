// Plataformas sin lectura de pasos (web). Metro usa index.ios.ts / index.android.ts en
// los teléfonos; este archivo además le da los tipos a TypeScript.
import type { ProveedorSalud } from './tipos';

export const proveedorSalud: ProveedorSalud = {
  fuente: 'ninguna',
  disponibilidad: async () => 'no_disponible',
  estadoPermiso: async () => 'denegado',
  solicitarPermiso: async () => 'denegado',
  leerPasos: async () => [],
  abrirConfiguracion: async () => {},
};

export const URL_HEALTH_CONNECT =
  'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';
