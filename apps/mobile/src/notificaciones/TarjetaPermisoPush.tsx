import { textos } from '@apatapo/shared';
import { Boton } from '../ui/Boton';
import { Tarjeta } from '../ui/Tarjeta';
import { Texto } from '../ui/Texto';
import { abrirAjustes } from './push';
import { useEstadoPush } from './useEstadoPush';

/** Explica para qué son los avisos antes de mostrar el diálogo del sistema. */
export function TarjetaPermisoPush() {
  const { estado, activar } = useEstadoPush();
  if (estado !== 'pendiente' && estado !== 'denegado') return null;

  return (
    <Tarjeta titulo={textos.notificaciones.permisoTitulo}>
      {estado === 'pendiente' ? (
        <>
          <Texto variante="secundario">{textos.notificaciones.permisoExplicacion}</Texto>
          <Boton titulo={textos.notificaciones.activar} onPress={activar} />
        </>
      ) : (
        <>
          <Texto variante="secundario">{textos.notificaciones.permisoDenegado}</Texto>
          <Boton
            variante="secundario"
            titulo={textos.notificaciones.abrirAjustes}
            onPress={abrirAjustes}
          />
        </>
      )}
    </Tarjeta>
  );
}
