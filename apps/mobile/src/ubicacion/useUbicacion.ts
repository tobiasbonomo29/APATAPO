import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';

export type Posicion = { lat: number; lng: number };

/**
 * Ubicación solo mientras se usa la app y solo para buscar locales cercanos. No se envía
 * al servidor más que como parámetro de búsqueda ni se guarda (CLAUDE.md, privacidad).
 *
 * `preguntar`: si es false, no muestra el diálogo del sistema (p. ej. desde Inicio).
 */
export function useUbicacion({ preguntar }: { preguntar: boolean }) {
  const [permiso, setPermiso] = useState<'concedido' | 'denegado' | 'desconocido'>('desconocido');
  const [posicion, setPosicion] = useState<Posicion | null>(null);

  const obtener = useCallback(async () => {
    const ultima = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 });
    if (ultima) setPosicion({ lat: ultima.coords.latitude, lng: ultima.coords.longitude });
    const actual = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    setPosicion({ lat: actual.coords.latitude, lng: actual.coords.longitude });
  }, []);

  const solicitar = useCallback(async () => {
    const r = await Location.requestForegroundPermissionsAsync();
    setPermiso(r.granted ? 'concedido' : 'denegado');
    if (r.granted) await obtener().catch(() => undefined);
  }, [obtener]);

  useEffect(() => {
    void (async () => {
      const actual = await Location.getForegroundPermissionsAsync();
      if (actual.granted) {
        setPermiso('concedido');
        await obtener().catch(() => undefined);
      } else if (preguntar && actual.canAskAgain) {
        await solicitar();
      } else {
        setPermiso('denegado');
      }
    })();
  }, [obtener, preguntar, solicitar]);

  return { permiso, posicion, solicitar };
}
