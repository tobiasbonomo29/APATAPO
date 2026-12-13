import { textos, tokens } from '@apatapo/shared';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';
import type { HistorialPatas, MovimientoPatas } from '../src/datos/tipos';
import { fechaCorta, fechaHora } from '../src/lib/formato';
import { supabase } from '../src/lib/supabase';
import { ChipSaldo } from '../src/ui/ChipSaldo';
import { Pantalla } from '../src/ui/Pantalla';
import { Tarjeta } from '../src/ui/Tarjeta';
import { Texto } from '../src/ui/Texto';
import { fuente } from '../src/ui/fuentes';

function Cifra({ etiqueta, valor }: { etiqueta: string; valor: number }) {
  return (
    <View
      style={estilos.cifra}
      accessible
      accessibilityLabel={`${etiqueta}: ${textos.general.patas(valor)}`}
    >
      <Texto variante="subtitulo">{valor.toLocaleString('es-CL')}</Texto>
      <Texto variante="pequeno">{etiqueta}</Texto>
    </View>
  );
}

function Movimiento({ m }: { m: MovimientoPatas }) {
  const base = textos.historial.tipos[m.tipo] ?? m.tipo;
  const titulo = m.tipo === 'ganada' && m.detalle ? `${base} ${m.detalle}` : base;
  const detalle = m.tipo === 'ganada' ? null : m.detalle;
  return (
    <View style={estilos.movimiento} accessible>
      <View style={{ flex: 1 }}>
        <Texto>{titulo}</Texto>
        {detalle ? <Texto variante="pequeno">{detalle}</Texto> : null}
        <Texto variante="pequeno">{fechaHora(m.creado_en)}</Texto>
      </View>
      <Texto
        style={[
          estilos.cantidad,
          { color: m.cantidad > 0 ? tokens.color.exito : tokens.color.texto },
        ]}
      >
        {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
      </Texto>
    </View>
  );
}

export default function HistorialPatasPantalla() {
  const [h, setH] = useState<HistorialPatas | null>(null);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data } = await supabase.rpc('historial_patas');
    if (data) setH(data as HistorialPatas);
    setCargando(false);
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} />}>
      <Stack.Screen options={{ title: textos.perfil.historialPatas }} />
      {!h ? (
        <ActivityIndicator color={tokens.color.acento} />
      ) : (
        <>
          <ChipSaldo saldo={h.saldo} />
          <View style={estilos.cifras}>
            <Cifra etiqueta={textos.historial.ganadas} valor={h.ganadas} />
            <Cifra etiqueta={textos.historial.gastadas} valor={h.gastadas} />
            <Cifra etiqueta={textos.historial.vencidas} valor={h.vencidas} />
          </View>
          <Tarjeta titulo={textos.historial.porVencer}>
            {h.por_vencer.length === 0 ? (
              <Texto variante="secundario">{textos.historial.nadaPorVencer}</Texto>
            ) : (
              h.por_vencer.map((p) => (
                <Texto key={p.vence_el}>
                  {textos.historial.vencenEl(fechaCorta(p.vence_el), p.cantidad)}
                </Texto>
              ))
            )}
          </Tarjeta>
          <Texto variante="subtitulo">{textos.historial.movimientos}</Texto>
          {h.movimientos.length === 0 ? (
            <Texto variante="secundario">{textos.historial.sinMovimientos}</Texto>
          ) : (
            h.movimientos.map((m) => <Movimiento key={m.id} m={m} />)
          )}
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cifras: { flexDirection: 'row', gap: tokens.espacio.sm },
  cifra: {
    flex: 1,
    backgroundColor: tokens.color.superficie,
    borderRadius: tokens.radio.md,
    padding: tokens.espacio.sm,
    alignItems: 'center',
  },
  movimiento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.sm,
    paddingVertical: tokens.espacio.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: tokens.color.borde,
  },
  cantidad: { fontFamily: fuente.display, fontSize: tokens.tipografia.subtitulo },
});
