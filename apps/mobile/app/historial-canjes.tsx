import { textos, tokens } from '@apatapo/shared';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import type { CanjeHistorial } from '../src/datos/tipos';
import { fechaHora } from '../src/lib/formato';
import { supabase } from '../src/lib/supabase';
import { Pantalla } from '../src/ui/Pantalla';
import { Texto } from '../src/ui/Texto';
import { fuente } from '../src/ui/fuentes';

export default function HistorialCanjesPantalla() {
  const [canjes, setCanjes] = useState<CanjeHistorial[] | null>(null);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data } = await supabase.rpc('historial_canjes');
    setCanjes((data as CanjeHistorial[] | null) ?? []);
    setCargando(false);
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} />}>
      <Stack.Screen options={{ title: textos.perfil.historialCanjes }} />
      {!canjes ? (
        <ActivityIndicator color={tokens.color.acento} />
      ) : canjes.length === 0 ? (
        <Texto variante="secundario">{textos.historial.sinCanjes}</Texto>
      ) : (
        canjes.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            onPress={() =>
              router.push({ pathname: '/comercio/[id]', params: { id: c.comercio_id } })
            }
            style={estilos.canje}
          >
            <View style={{ flex: 1 }}>
              <Texto>{c.premio}</Texto>
              <Texto variante="secundario">{c.comercio}</Texto>
              <Texto variante="pequeno">
                {textos.historial.estadosCanje[c.estado]} ·{' '}
                {fechaHora(c.validado_en ?? c.creado_en)}
              </Texto>
            </View>
            <Texto style={estilos.precio}>-{c.precio_patas}</Texto>
          </Pressable>
        ))
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  canje: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    gap: tokens.espacio.sm,
    paddingVertical: tokens.espacio.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: tokens.color.borde,
  },
  precio: { fontFamily: fuente.negrita },
});
