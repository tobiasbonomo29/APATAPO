import { textos, tokens } from '@apatapo/shared';
import * as Application from 'expo-application';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { eliminarCuenta } from '../../src/auth/proveedores';
import { useSesion } from '../../src/auth/SesionProvider';
import { textoDeError } from '../../src/lib/errores';
import { abrirDocumento } from '../../src/lib/legal';
import { abrirAjustes } from '../../src/notificaciones/push';
import { proveedorSalud } from '../../src/salud';
import { Boton } from '../../src/ui/Boton';
import { Pantalla } from '../../src/ui/Pantalla';
import { Tarjeta } from '../../src/ui/Tarjeta';
import { Texto } from '../../src/ui/Texto';

function Fila({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={estilos.fila} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Texto variante="secundario">{etiqueta}</Texto>
      <Texto>{valor}</Texto>
    </View>
  );
}

export default function Perfil() {
  const { perfil, cerrarSesion } = useSesion();
  const [eliminando, setEliminando] = useState(false);

  const confirmarEliminacion = () => {
    Alert.alert(textos.perfil.eliminarConfirmacionTitulo, textos.perfil.eliminarConfirmacion, [
      { text: textos.general.cancelar, style: 'cancel' },
      {
        text: textos.perfil.eliminarConfirmar,
        style: 'destructive',
        onPress: async () => {
          setEliminando(true);
          try {
            await eliminarCuenta();
          } catch (e) {
            setEliminando(false);
            Alert.alert(textos.general.nombreApp, textoDeError(e));
          }
        },
      },
    ]);
  };

  return (
    <Pantalla>
      <Texto variante="titulo">{perfil?.nombre ?? textos.perfil.tab}</Texto>

      <Tarjeta titulo={textos.perfil.datos}>
        <Fila etiqueta={textos.perfil.comuna} valor={perfil?.comuna ?? '—'} />
        <Fila
          etiqueta={textos.perfil.celular}
          valor={
            perfil?.celular && perfil.celular_verificado
              ? `+${perfil.celular.replace(/^\+/, '')}`
              : textos.perfil.celularNoVerificado
          }
        />
      </Tarjeta>

      <Tarjeta>
        <Boton
          variante="secundario"
          titulo={textos.perfil.historialPatas}
          onPress={() => router.push('/historial-patas')}
        />
        <Boton
          variante="secundario"
          titulo={textos.perfil.historialCanjes}
          onPress={() => router.push('/historial-canjes')}
        />
      </Tarjeta>

      <Tarjeta titulo={textos.perfil.permisos}>
        <Boton
          variante="secundario"
          titulo={textos.perfil.accesoPasos}
          onPress={() => proveedorSalud.abrirConfiguracion()}
        />
        <Boton variante="secundario" titulo={textos.perfil.avisos} onPress={abrirAjustes} />
      </Tarjeta>

      <Tarjeta titulo={textos.perfil.ayudaYLegal}>
        <Boton
          variante="secundario"
          titulo={textos.perfil.ayuda}
          onPress={() => abrirDocumento('soporte')}
        />
        <Boton
          variante="secundario"
          titulo={textos.perfil.privacidad}
          onPress={() => abrirDocumento('privacidad')}
        />
        <Boton
          variante="secundario"
          titulo={textos.perfil.terminos}
          onPress={() => abrirDocumento('terminos')}
        />
      </Tarjeta>

      <View style={estilos.acciones}>
        <Boton variante="secundario" titulo={textos.auth.cerrarSesion} onPress={cerrarSesion} />
        <Boton
          variante="peligro"
          titulo={textos.perfil.eliminarCuenta}
          cargando={eliminando}
          onPress={confirmarEliminacion}
        />
      </View>

      <Texto variante="pequeno" style={estilos.version}>
        {textos.perfil.version(Application.nativeApplicationVersion ?? '—')}
      </Texto>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 32,
    alignItems: 'center',
  },
  acciones: { gap: tokens.espacio.sm, marginTop: tokens.espacio.md },
  version: { textAlign: 'center', marginTop: tokens.espacio.md },
});
