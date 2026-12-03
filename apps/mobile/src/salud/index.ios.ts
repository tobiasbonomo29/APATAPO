import { completarDias, fechaChile, inicioDelDiaChile, sumarDias } from '@apatapo/shared';
import {
  AuthorizationRequestStatus,
  ComparisonPredicateOperator,
  getRequestStatusForAuthorization,
  isHealthDataAvailable,
  queryStatisticsCollectionForQuantity,
  requestAuthorization,
} from '@kingstinct/react-native-healthkit';
import { Linking } from 'react-native';
import type { EstadoPermiso, ProveedorSalud } from './tipos';

const PASOS = 'HKQuantityTypeIdentifierStepCount';
const PERMISOS = { toRead: [PASOS] } as const;

async function estado(): Promise<EstadoPermiso> {
  const s = await getRequestStatusForAuthorization(PERMISOS);
  // HealthKit no revela si la persona negó la lectura: "ya se preguntó" es lo máximo.
  return s === AuthorizationRequestStatus.unnecessary ? 'desconocido' : 'sin_preguntar';
}

export const proveedorSalud: ProveedorSalud = {
  fuente: 'healthkit',

  async disponibilidad() {
    return isHealthDataAvailable() ? 'disponible' : 'no_disponible';
  },

  estadoPermiso: estado,

  async solicitarPermiso() {
    await requestAuthorization(PERMISOS);
    return estado();
  },

  async leerPasos(fechas) {
    if (fechas.length === 0) return [];
    const ordenadas = [...fechas].sort();
    const desde = inicioDelDiaChile(ordenadas[0]!);
    const hasta = inicioDelDiaChile(sumarDias(ordenadas.at(-1)!, 1));

    // Estadísticas por día ancladas a la medianoche de Chile. HealthKit ya evita contar
    // dos veces los pasos del iPhone y del reloj. Se excluyen los ingresados a mano.
    const estadisticas = await queryStatisticsCollectionForQuantity(
      PASOS,
      ['cumulativeSum'],
      desde,
      { day: 1 },
      {
        unit: 'count',
        filter: {
          date: { startDate: desde, endDate: hasta },
          NOT: [
            {
              metadata: {
                withMetadataKey: 'HKWasUserEntered',
                operatorType: ComparisonPredicateOperator.equalTo,
                value: true,
              },
            },
          ],
        },
      },
    );

    const dias = estadisticas
      .filter((e) => e.startDate)
      .map((e) => ({
        // Mediodía del intervalo para evitar problemas en los días de cambio de horario.
        fecha: fechaChile(new Date(e.startDate!.getTime() + 12 * 3600_000)),
        pasos: Math.round(e.sumQuantity?.quantity ?? 0),
        fuente: 'healthkit',
      }))
      .filter((d) => fechas.includes(d.fecha));

    return completarDias(dias, fechas, 'healthkit');
  },

  async abrirConfiguracion() {
    // iOS no permite abrir directamente la sección de Salud: se abre la app Salud.
    const salud = 'x-apple-health://';
    if (await Linking.canOpenURL(salud)) await Linking.openURL(salud);
    else await Linking.openSettings();
  },
};

export const URL_HEALTH_CONNECT =
  'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata';
