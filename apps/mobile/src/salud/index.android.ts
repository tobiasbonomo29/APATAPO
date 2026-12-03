import {
  agruparPasosPorDia,
  completarDias,
  inicioDelDiaChile,
  sumarDias,
  type RegistroPasos,
} from '@apatapo/shared';
import { Linking } from 'react-native';
import {
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';
import type { EstadoPermiso, ProveedorSalud } from './tipos';

/** RecordingMethod.RECORDING_METHOD_MANUAL_ENTRY de Health Connect. */
const INGRESO_MANUAL = 3;
const PERMISO_PASOS = { accessType: 'read', recordType: 'Steps' } as const;

let inicializado = false;
async function asegurarInicializado() {
  if (!inicializado) inicializado = await initialize();
  return inicializado;
}

async function estado(): Promise<EstadoPermiso> {
  if (!(await asegurarInicializado())) return 'denegado';
  const concedidos = await getGrantedPermissions();
  return concedidos.some((p) => p.recordType === 'Steps' && p.accessType === 'read')
    ? 'concedido'
    : 'sin_preguntar';
}

export const proveedorSalud: ProveedorSalud = {
  fuente: 'health_connect',

  async disponibilidad() {
    const sdk = await getSdkStatus();
    if (sdk === SdkAvailabilityStatus.SDK_AVAILABLE) return 'disponible';
    if (sdk === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
      return 'requiere_health_connect';
    }
    // Android 9 a 13 sin la app instalada también responde "no disponible".
    return 'requiere_health_connect';
  },

  estadoPermiso: estado,

  async solicitarPermiso() {
    if (!(await asegurarInicializado())) return 'denegado';
    const concedidos = await requestPermission([PERMISO_PASOS]);
    return concedidos.some((p) => p.recordType === 'Steps') ? 'concedido' : 'denegado';
  },

  async leerPasos(fechas) {
    if (fechas.length === 0) return [];
    await asegurarInicializado();
    const ordenadas = [...fechas].sort();
    const desde = inicioDelDiaChile(ordenadas[0]!);
    const hasta = inicioDelDiaChile(sumarDias(ordenadas.at(-1)!, 1));

    const registros: RegistroPasos[] = [];
    let pageToken: string | undefined;
    do {
      const pagina = await readRecords('Steps', {
        timeRangeFilter: {
          operator: 'between',
          startTime: desde.toISOString(),
          endTime: hasta.toISOString(),
        },
        pageSize: 1000,
        ...(pageToken ? { pageToken } : {}),
      });
      for (const r of pagina.records) {
        registros.push({
          inicio: new Date(r.startTime),
          pasos: r.count,
          origen: r.metadata?.dataOrigin ?? 'desconocido',
          manual: r.metadata?.recordingMethod === INGRESO_MANUAL,
        });
      }
      pageToken = pagina.pageToken || undefined;
    } while (pageToken);

    const dias = agruparPasosPorDia(registros)
      .filter((d) => fechas.includes(d.fecha))
      .map((d) => ({ ...d, fuente: `health_connect:${d.fuente}` }));
    return completarDias(dias, fechas, 'health_connect');
  },

  async abrirConfiguracion() {
    try {
      openHealthConnectSettings();
    } catch {
      await Linking.openSettings();
    }
  },
};

export const URL_HEALTH_CONNECT =
  'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';
