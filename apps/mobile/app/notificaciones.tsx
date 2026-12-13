import { textos, tokens } from '@apatapo/shared';
import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';
import type { Notificacion } from '../src/datos/tipos';
import { TarjetaPermisoPush } from '../src/notificaciones/TarjetaPermisoPush';
import { fechaHora } from '../src/lib/formato';
import { supabase } from '../src/lib/supabase';
import { Pantalla } from '../src/ui/Pantalla';
import { Texto } from '../src/ui/Texto';
import { fuente } from '../src/ui/fuentes';

function contenido(n: Notificacion) {
  switch (n.tipo) {
    case 'canje_validado':
      return textos.notificaciones.canjeValidado(n.datos as never);
    case 'premio_desafio':
      return textos.notificaciones.premioDesafio(n.datos as never);
    case 'patas_por_vencer':
      return textos.notificaciones.patasPorVencer(n.datos as never);
  }
}

export default function NotificacionesPantalla() {
  const [lista, setLista] = useState<Notificacion[] | null>(null);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data } = await supabase.rpc('mis_notificaciones');
    setLista((data as Notificacion[] | null) ?? []);
    setCargando(false);
    // Al verlas quedan leídas; la lista conserva el estado anterior para resaltar las nuevas.
    await supabase.rpc('marcar_notificaciones_leidas');
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} />}>
      <Stack.Screen options={{ title: textos.notificaciones.titulo }} />
      <TarjetaPermisoPush />
      {!lista ? (
        <ActivityIndicator color={tokens.color.acento} />
      ) : lista.length === 0 ? (
        <Texto variante="secundario">{textos.notificaciones.vacio}</Texto>
      ) : (
        lista.map((n) => {
          const { titulo, cuerpo } = contenido(n);
          return (
            <View key={n.id} style={[estilos.aviso, !n.leida && estilos.nueva]} accessible>
              <Texto style={estilos.titulo}>{titulo}</Texto>
              <Texto variante="secundario">{cuerpo}</Texto>
              <Texto variante="pequeno">{fechaHora(n.creado_en)}</Texto>
            </View>
          );
        })
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  aviso: {
    gap: 4,
    padding: tokens.espacio.md,
    borderRadius: tokens.radio.md,
    borderWidth: 1,
    borderColor: tokens.color.borde,
  },
  nueva: { borderColor: tokens.color.acento, borderWidth: 2 },
  titulo: { fontFamily: fuente.negrita },
});
