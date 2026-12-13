import { textos, tokens } from '@apatapo/shared';
import * as Application from 'expo-application';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { eliminarCuenta } from '../../src/auth/proveedores';
import { useSesion } from '../../src/auth/SesionProvider';
import { textoDeError } from '../../src/lib/errores';
import { celularLegible } from '../../src/lib/formato';
import { abrirDocumento } from '../../src/lib/legal';
import { supabase } from '../../src/lib/supabase';
import { abrirAjustes } from '../../src/notificaciones/push';
import { proveedorSalud } from '../../src/salud';
import { fuente } from '../../src/ui/fuentes';
import { ListaOpciones } from '../../src/ui/ListaOpciones';
import { Pantalla } from '../../src/ui/Pantalla';
import { Texto } from '../../src/ui/Texto';

/** Saldo para la cabecera. Se pide al servidor cada vez que se abre la pestaña. */
function useSaldo() {
  const [saldo, setSaldo] = useState<number | null>(null);
  useFocusEffect(
    useCallback(() => {
      void supabase.rpc('resumen_inicio').then(({ data }) => {
        if (data) setSaldo((data as { saldo: number }).saldo);
      });
    }, []),
  );
  return saldo;
}

export default function Perfil() {
  const { perfil, cerrarSesion } = useSesion();
  const saldo = useSaldo();
  const [eliminando, setEliminando] = useState(false);
  const p = textos.perfil;

  const confirmarEliminacion = () => {
    Alert.alert(p.eliminarConfirmacionTitulo, p.eliminarConfirmacion, [
      { text: textos.general.cancelar, style: 'cancel' },
      {
        text: p.eliminarConfirmar,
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

  const nombre = perfil?.nombre ?? p.tab;
  const celular =
    perfil?.celular && perfil.celular_verificado
      ? celularLegible(perfil.celular)
      : p.celularNoVerificado;

  return (
    <Pantalla>
      <View style={estilos.cabecera}>
        <View style={estilos.avatar} accessibilityElementsHidden>
          <Texto style={estilos.inicial}>{nombre.charAt(0).toUpperCase()}</Texto>
        </View>
        <View style={estilos.datos}>
          <Texto variante="titulo" style={estilos.nombre} numberOfLines={1}>
            {nombre}
          </Texto>
          <Texto style={estilos.datoClaro}>{perfil?.comuna ?? '—'}</Texto>
          <Texto style={estilos.datoClaro} accessibilityLabel={`${p.celular}: ${celular}`}>
            {celular}
          </Texto>
        </View>
        {saldo != null ? (
          <View style={estilos.saldo} accessible accessibilityLabel={textos.general.patas(saldo)}>
            <Texto style={estilos.saldoCifra}>{saldo.toLocaleString('es-CL')}</Texto>
            <Texto style={estilos.saldoEtiqueta}>{textos.perfil.patas}</Texto>
          </View>
        ) : null}
      </View>

      <ListaOpciones
        titulo={p.actividad}
        opciones={[
          {
            etiqueta: p.historialPatas,
            icono: 'paw-outline',
            onPress: () => router.push('/historial-patas'),
          },
          {
            etiqueta: p.historialCanjes,
            icono: 'receipt-outline',
            onPress: () => router.push('/historial-canjes'),
          },
          {
            etiqueta: textos.notificaciones.titulo,
            icono: 'notifications-outline',
            onPress: () => router.push('/notificaciones'),
          },
        ]}
      />

      <ListaOpciones
        titulo={p.permisos}
        opciones={[
          {
            etiqueta: p.accesoPasos,
            icono: 'fitness-outline',
            externo: true,
            onPress: () => proveedorSalud.abrirConfiguracion(),
          },
          {
            etiqueta: p.avisos,
            icono: 'notifications-circle-outline',
            externo: true,
            onPress: abrirAjustes,
          },
        ]}
      />

      <ListaOpciones
        titulo={p.ayudaYLegal}
        opciones={[
          {
            etiqueta: p.ayuda,
            icono: 'help-circle-outline',
            externo: true,
            onPress: () => abrirDocumento('soporte'),
          },
          {
            etiqueta: p.privacidad,
            icono: 'shield-checkmark-outline',
            externo: true,
            onPress: () => abrirDocumento('privacidad'),
          },
          {
            etiqueta: p.terminos,
            icono: 'document-text-outline',
            externo: true,
            onPress: () => abrirDocumento('terminos'),
          },
        ]}
      />

      <ListaOpciones
        titulo={p.cuenta}
        opciones={[
          { etiqueta: textos.auth.cerrarSesion, icono: 'log-out-outline', onPress: cerrarSesion },
          {
            etiqueta: p.eliminarCuenta,
            icono: 'trash-outline',
            peligro: true,
            cargando: eliminando,
            onPress: confirmarEliminacion,
          },
        ]}
      />

      <Texto variante="pequeno" style={estilos.version}>
        {p.version(Application.nativeApplicationVersion ?? '—')}
      </Texto>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.md,
    backgroundColor: tokens.color.noche,
    borderRadius: tokens.radio.xl,
    padding: tokens.espacio.lg - 4,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: tokens.color.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inicial: { fontFamily: fuente.display, fontSize: 26, color: tokens.color.textoSobrePrimario },
  datos: { flex: 1, gap: 2 },
  nombre: { color: tokens.color.textoSobreNoche, fontSize: 24 },
  datoClaro: { color: 'rgba(250, 247, 240, 0.75)', fontSize: 14 },
  saldo: { alignItems: 'center' },
  saldoCifra: { fontFamily: fuente.display, fontSize: 24, color: tokens.color.primario },
  saldoEtiqueta: { color: 'rgba(250, 247, 240, 0.75)', fontSize: 12 },
  version: { textAlign: 'center' },
});
