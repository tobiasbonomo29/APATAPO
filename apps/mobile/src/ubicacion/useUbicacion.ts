import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

export type Posicion = { lat: number; lng: number };

/** Sin señal, el sistema puede no responder nunca: pasado este tiempo se da por fallida. */
const ESPERA_MAXIMA_MS = 10_000;

function conLimite<T>(promesa: Promise<T>, ms: number): Promise<T> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rechazar) => {
    reloj = setTimeout(() => rechazar(new Error('ubicacion_sin_respuesta')), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(reloj));
}

/**
 * Ubicación solo mientras se usa la app y solo para buscar locales cercanos. No se envía
 * al servidor más que como parámetro de búsqueda ni se guarda (CLAUDE.md, privacidad).
 *
 * `preguntar`: si es false, no muestra el diálogo del sistema (p. ej. desde Inicio).
 *
 * `sinPosicion`: hay permiso, pero el teléfono no entregó la posición (ubicación apagada
 * en Ajustes, sin señal). Quien usa el hook debe tratarlo como si no hubiera permiso.
 */
export function useUbicacion({ preguntar }: { preguntar: boolean }) {
  const [permiso, setPermiso] = useState<'concedido' | 'denegado' | 'desconocido'>('desconocido');
  const [posicion, setPosicion] = useState<Posicion | null>(null);
  const [fallo, setFallo] = useState(false);

  const obtener = useCallback(async () => {
    try {
      const ultima = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 });
      if (ultima) setPosicion({ lat: ultima.coords.latitude, lng: ultima.coords.longitude });
      const actual = await conLimite(
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        ESPERA_MAXIMA_MS,
      );
      setPosicion({ lat: actual.coords.latitude, lng: actual.coords.longitude });
      setFallo(false);
    } catch {
      setFallo(true);
    }
  }, []);

  const pedirPermiso = useCallback(async () => {
    const r = await Location.requestForegroundPermissionsAsync();
    setPermiso(r.granted ? 'concedido' : 'denegado');
    if (r.granted) await obtener();
  }, [obtener]);

  /** Revisa el permiso sin preguntar (al abrir y al volver de Ajustes). */
  const revisar = useCallback(
    async (puedePreguntar: boolean) => {
      const actual = await Location.getForegroundPermissionsAsync();
      if (actual.granted) {
        setPermiso('concedido');
        await obtener();
      } else if (puedePreguntar && actual.canAskAgain) {
        await pedirPermiso();
      } else {
        setPermiso('denegado');
      }
    },
    [obtener, pedirPermiso],
  );

  /**
   * Botón "Activar ubicación". Si el sistema ya no muestra el diálogo (la persona lo negó
   * antes), abre los Ajustes de la app.
   */
  const solicitar = useCallback(async () => {
    const actual = await Location.getForegroundPermissionsAsync();
    if (actual.granted) await obtener();
    else if (actual.canAskAgain) await pedirPermiso();
    else await Linking.openSettings();
  }, [obtener, pedirPermiso]);

  useEffect(() => {
    void revisar(preguntar);
  }, [preguntar, revisar]);

  // Al volver a la app (por ejemplo, desde Ajustes), se revisa de nuevo si falta algo.
  useEffect(() => {
    if (permiso === 'concedido' && !fallo) return;
    const sub = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void revisar(false);
    });
    return () => sub.remove();
  }, [permiso, fallo, revisar]);

  return { permiso, posicion, sinPosicion: fallo && posicion === null, solicitar };
}
