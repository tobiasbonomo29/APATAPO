import { registrarEvento } from '../../src/lib/observabilidad';
import { textos, tokens } from '@apatapo/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { cancelarCanje, estadoCanje, generarCodigo } from '../../src/datos/comercios';
import { textoDeError } from '../../src/lib/errores';
import { haptica } from '../../src/lib/haptica';
import { supabase } from '../../src/lib/supabase';
import { Boton } from '../../src/ui/Boton';
import { Pantalla } from '../../src/ui/Pantalla';
import { Tarjeta } from '../../src/ui/Tarjeta';
import { Texto } from '../../src/ui/Texto';
import { fuente } from '../../src/ui/fuentes';

type Params = {
  id: string;
  codigo: string;
  expiraEn: string;
  premio: string;
  premioId: string;
  comercio: string;
  saldoAntes: string;
  saldoDespues: string;
};

type Estado = 'pendiente' | 'validado' | 'vencido' | 'cancelado';

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Escucha el canje: Realtime para enterarse al instante, y consulta cada 5 s como respaldo. */
function useEstadoCanje(id: string, activo: boolean, onCambio: (e: Estado) => void) {
  useEffect(() => {
    if (!activo) return;
    const canal = supabase
      .channel(`canje-${id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'canjes', filter: `id=eq.${id}` },
        (cambio) => onCambio((cambio.new as { estado: Estado }).estado),
      )
      .subscribe();
    const respaldo = setInterval(() => {
      void estadoCanje(id).then((e) => e && onCambio(e));
    }, 5000);
    return () => {
      clearInterval(respaldo);
      void supabase.removeChannel(canal);
    };
  }, [id, activo, onCambio]);
}

export default function CodigoCanje() {
  const p = useLocalSearchParams<Params>();
  const [estado, setEstado] = useState<Estado>('pendiente');
  const [restante, setRestante] = useState(() => new Date(p.expiraEn).getTime() - Date.now());
  const [ocupado, setOcupado] = useState(false);

  useEstadoCanje(p.id, estado === 'pendiente', setEstado);

  useEffect(() => {
    if (estado !== 'validado') return;
    haptica.exito();
    registrarEvento('canje_validado', { premio_id: p.premioId });
  }, [estado, p.premioId]);

  useEffect(() => {
    if (estado !== 'pendiente') return;
    const t = setInterval(() => {
      const ms = new Date(p.expiraEn).getTime() - Date.now();
      setRestante(ms);
      if (ms <= 0) {
        // Último chequeo por si el cajero validó justo antes de vencer.
        void estadoCanje(p.id).then((e) => setEstado(e === 'validado' ? 'validado' : 'vencido'));
      }
    }, 1000);
    return () => clearInterval(t);
  }, [estado, p.expiraEn, p.id]);

  const cancelar = () => {
    Alert.alert(textos.canje.cancelar, textos.canje.cancelarConfirmacion, [
      { text: textos.general.volver, style: 'cancel' },
      {
        text: textos.canje.cancelar,
        style: 'destructive',
        onPress: async () => {
          setOcupado(true);
          try {
            await cancelarCanje(p.id);
            router.back();
          } catch (e) {
            Alert.alert(textos.general.nombreApp, textoDeError(e));
          } finally {
            setOcupado(false);
          }
        },
      },
    ]);
  };

  const generarOtro = async () => {
    setOcupado(true);
    try {
      const c = await generarCodigo(p.premioId);
      router.replace({
        pathname: '/canje/[id]',
        params: {
          ...p,
          id: c.canje_id,
          codigo: c.codigo,
          expiraEn: c.expira_en,
          saldoAntes: String(c.saldo_antes),
          saldoDespues: String(c.saldo_despues),
        },
      });
    } catch (e) {
      Alert.alert(textos.general.nombreApp, textoDeError(e));
      router.back();
    } finally {
      setOcupado(false);
    }
  };

  if (estado === 'validado') {
    return (
      <Pantalla
        centrado
        pie={<Boton titulo={textos.canje.volverInicio} onPress={() => router.dismissTo('/')} />}
      >
        <Stack.Screen options={{ title: '', headerBackVisible: false, gestureEnabled: false }} />
        <View style={estilos.exito} accessibilityLiveRegion="assertive">
          <Texto style={estilos.check}>✓</Texto>
          <Texto variante="titulo" style={estilos.centro}>
            {textos.canje.exito}
          </Texto>
          <Texto variante="secundario" style={estilos.centro}>
            {textos.canje.exitoDetalle(p.premio, p.comercio)}
          </Texto>
          <Texto variante="pequeno" style={estilos.centro}>
            {textos.canje.calificar}
          </Texto>
        </View>
      </Pantalla>
    );
  }

  if (estado === 'vencido' || estado === 'cancelado') {
    return (
      <Pantalla
        centrado
        pie={
          <>
            <Boton titulo={textos.canje.generarOtro} cargando={ocupado} onPress={generarOtro} />
            <Boton variante="texto" titulo={textos.general.volver} onPress={() => router.back()} />
          </>
        }
      >
        <Stack.Screen options={{ title: '' }} />
        <Texto variante="titulo" style={estilos.centro}>
          {textos.canje.vencido}
        </Texto>
        <Texto variante="secundario" style={estilos.centro}>
          {textos.canje.vencidoDetalle}
        </Texto>
      </Pantalla>
    );
  }

  return (
    <Pantalla
      pie={
        <Boton
          variante="peligro"
          titulo={textos.canje.cancelar}
          cargando={ocupado}
          onPress={cancelar}
        />
      }
    >
      <Stack.Screen options={{ title: textos.canje.titulo }} />
      <Texto variante="subtitulo" style={estilos.centro}>
        {p.premio}
      </Texto>
      <Texto variante="secundario" style={estilos.centro}>
        {p.comercio}
      </Texto>

      <View
        style={estilos.codigo}
        accessible
        accessibilityLabel={`${textos.canje.titulo}: ${p.codigo.split('').join(' ')}`}
      >
        {p.codigo.split('').map((d, i) => (
          <View key={i} style={estilos.digito}>
            <Texto style={estilos.digitoTexto}>{d}</Texto>
          </View>
        ))}
      </View>
      <Texto style={estilos.centro}>{textos.canje.instruccion}</Texto>
      <Texto
        variante="subtitulo"
        style={[estilos.centro, restante < 30_000 && { color: tokens.color.error }]}
        accessibilityLiveRegion="polite"
      >
        {textos.canje.venceEn(mmss(restante))}
      </Texto>

      <Tarjeta>
        <View style={estilos.fila}>
          <Texto variante="secundario">{textos.canje.saldoAntes}</Texto>
          <Texto>{textos.general.patas(Number(p.saldoAntes))}</Texto>
        </View>
        <View style={estilos.fila}>
          <Texto variante="secundario">{textos.canje.saldoDespues}</Texto>
          <Texto style={{ fontFamily: fuente.negrita }}>
            {textos.general.patas(Number(p.saldoDespues))}
          </Texto>
        </View>
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  centro: { textAlign: 'center' },
  codigo: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: tokens.espacio.sm,
    marginVertical: tokens.espacio.lg,
  },
  digito: {
    width: 68,
    height: 88,
    borderRadius: tokens.radio.md,
    backgroundColor: tokens.color.tarjeta,
    borderWidth: 2,
    borderColor: tokens.color.noche,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitoTexto: {
    fontSize: 44,
    fontFamily: fuente.display,
    color: tokens.color.texto,
    fontVariant: ['tabular-nums'],
  },
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
  exito: { alignItems: 'center', gap: tokens.espacio.md },
  check: {
    fontSize: 56,
    color: tokens.color.textoSobrePrimario,
    backgroundColor: tokens.color.primario,
    width: 96,
    height: 96,
    borderRadius: 48,
    textAlign: 'center',
    lineHeight: 96,
    overflow: 'hidden',
  },
});
