import Ionicons from '@expo/vector-icons/Ionicons';
import { textos, tokens } from '@apatapo/shared';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { abrirDocumento } from '../src/lib/legal';
import { proveedorSalud, URL_HEALTH_CONNECT } from '../src/salud';
import { useSalud } from '../src/salud/SaludProvider';
import { Boton } from '../src/ui/Boton';
import { IconoDestacado } from '../src/ui/IconoDestacado';
import { Pantalla } from '../src/ui/Pantalla';
import { Texto } from '../src/ui/Texto';

/** Punto de la lista de qué se lee y qué no. */
function Punto({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <View style={estilos.punto}>
      <Ionicons
        name={ok ? 'checkmark-circle' : 'close-circle'}
        size={22}
        color={ok ? tokens.color.acento : tokens.color.textoSecundario}
      />
      <Texto style={estilos.puntoTexto}>{texto}</Texto>
    </View>
  );
}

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
        <IconoDestacado icono="download-outline" />
        <Texto variante="titulo">{textos.permisosSalud.titulo}</Texto>
        <Texto variante="secundario">{textos.permisosSalud.healthConnectNoInstalado}</Texto>
      </Pantalla>
    );
  }

  if (disponibilidad === 'no_disponible') {
    return (
      <Pantalla centrado>
        <IconoDestacado icono="alert-circle-outline" tono="alerta" />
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
      <IconoDestacado icono="footsteps" />
      <Texto variante="titulo">{textos.permisosSalud.titulo}</Texto>
      <Texto variante="secundario">{textos.permisosSalud.explicacion}</Texto>
      <View style={estilos.lista}>
        <Punto ok texto={textos.permisosSalud.leemos} />
        <Punto ok texto={textos.permisosSalud.uso} />
        <Punto ok={false} texto={textos.permisosSalud.noLeemos} />
      </View>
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

const estilos = StyleSheet.create({
  lista: {
    gap: tokens.espacio.sm + 4,
    backgroundColor: tokens.color.tarjeta,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.borde,
    padding: tokens.espacio.md,
  },
  punto: { flexDirection: 'row', gap: tokens.espacio.sm, alignItems: 'flex-start' },
  puntoTexto: { flex: 1 },
});
