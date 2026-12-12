import { enExpoGo } from '../lib/expoGo';
import { proveedorSimulado } from './simulado';
import type { ProveedorSalud } from './tipos';

// Carga diferida: en Expo Go el módulo nativo no existe y no debe importarse.
export const proveedorSalud: ProveedorSalud = enExpoGo
  ? proveedorSimulado
  : // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('./healthConnect') as { proveedorSalud: ProveedorSalud }).proveedorSalud;

export const URL_HEALTH_CONNECT =
  'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';
