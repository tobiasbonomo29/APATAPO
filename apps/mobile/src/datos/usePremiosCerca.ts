import { useEffect, useState } from 'react';
import { useSesion } from '../auth/SesionProvider';
import { useUbicacion } from '../ubicacion/useUbicacion';
import { comerciosCercanos, comerciosPorComuna } from './comercios';
import type { ComercioResumen } from './tipos';

/** Los 2 locales más cercanos con premios (o de la comuna si no hay ubicación). */
export function usePremiosCerca(): ComercioResumen[] | null {
  const { perfil } = useSesion();
  const { permiso, posicion, sinPosicion } = useUbicacion({ preguntar: false });
  const [comercios, setComercios] = useState<ComercioResumen[] | null>(null);
  const zona = posicion ? `${posicion.lat.toFixed(2)},${posicion.lng.toFixed(2)}` : null;

  useEffect(() => {
    let vigente = true;
    const cargar = async () => {
      if (permiso === 'concedido' && posicion)
        return comerciosCercanos(posicion.lat, posicion.lng, null);
      if ((permiso === 'denegado' || sinPosicion) && perfil?.comuna)
        return comerciosPorComuna(perfil.comuna, null);
      return null;
    };
    cargar()
      .then((r) => {
        if (vigente && r) setComercios(r.filter((c) => c.precio_desde != null).slice(0, 2));
      })
      .catch(() => vigente && setComercios([]));
    return () => {
      vigente = false;
    };
  }, [permiso, sinPosicion, zona, perfil?.comuna]);

  return comercios;
}
