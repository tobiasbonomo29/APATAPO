import { textos } from '@apatapo/shared';
import { useState } from 'react';
import { Linking } from 'react-native';
import { abrirDocumento } from '../src/lib/legal';
import { proveedorSalud, URL_HEALTH_CONNECT } from '../src/salud';
import { useSalud } from '../src/salud/SaludProvider';
import { Boton } from '../src/ui/Boton';
import { Pantalla } from '../src/ui/Pantalla';
import { Texto } from '../src/ui/Texto';

/** Sin permiso de pasos la app no puede sumar Patas: se explica y se permite reintentar. */
export default function PermisoSalud() {
  const { disponibilidad, permiso, solicitar, refrescar } = useSalud();
  const [cargando, setCargando] = useState(false);

  const pedir = async () => {
    setCargando(true);
    try {
      await solicitar();
    } finally {
      setCargando(false);
    }
  };

  if (disponibilidad === 'requiere_health_connect') {
    return (
      <Pantalla
        centrado
        pie={
          <>
            <Boton
              titulo={textos.permisosSalud.instalarHealthConnect}
              onPress={() => Linking.openURL(URL_HEALTH_CONNECT)}
            />
            <Boton variante="texto" titulo={textos.general.reintentar} onPress={refrescar} />
          </>
        }
      >
        <Texto variante="titulo">{textos.permisosSalud.titulo}</Texto>
        <Texto variante="secundario">{textos.permisosSalud.healthConnectNoInstalado}</Texto>
      </Pantalla>
    );
  }

  if (disponibilidad === 'no_disponible') {
    return (
      <Pantalla centrado>
        <Texto variante="titulo">{textos.permisosSalud.titulo}</Texto>
        <Texto variante="secundario">{textos.permisosSalud.noDisponible}</Texto>
      </Pantalla>
    );
  }

  const denegado = permiso === 'denegado';

  return (
    <Pantalla
      centrado
      pie={
        <>
          <Boton titulo={textos.permisosSalud.permitir} cargando={cargando} onPress={pedir} />
          {denegado ? (
            <Boton
              variante="secundario"
              titulo={textos.permisosSalud.abrirConfiguracion}
              onPress={() => proveedorSalud.abrirConfiguracion()}
            />
          ) : null}
        </>
      }
    >
      <Texto variante="titulo">{textos.permisosSalud.titulo}</Texto>
      <Texto variante="secundario">{textos.permisosSalud.explicacion}</Texto>
      <Boton
        variante="texto"
        titulo={textos.permisosSalud.verPrivacidad}
        onPress={() => abrirDocumento('privacidad')}
      />
      {denegado ? (
        <Texto variante="error" accessibilityLiveRegion="polite">
          {textos.permisosSalud.denegado}
        </Texto>
      ) : null}
    </Pantalla>
  );
}
