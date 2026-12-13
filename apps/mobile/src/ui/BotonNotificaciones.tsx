import Ionicons from '@expo/vector-icons/Ionicons';
import { textos, tokens } from '@apatapo/shared';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSesion } from '../auth/SesionProvider';
import { supabase } from '../lib/supabase';
import { Texto } from './Texto';
import { fuente } from './fuentes';

/** Campana con el número de avisos sin leer; se actualiza en vivo por Realtime. */
export function BotonNotificaciones() {
  const { sesion } = useSesion();
  const [sinLeer, setSinLeer] = useState(0);
  const usuario = sesion?.user.id;

  const cargar = useCallback(async () => {
    const { data } = await supabase.rpc('notificaciones_sin_leer');
    setSinLeer(typeof data === 'number' ? data : 0);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  useEffect(() => {
    if (!usuario) return;
    const canal = supabase
      .channel(`notificaciones:${usuario}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notificaciones',
          filter: `perfil_id=eq.${usuario}`,
        },
        () => void cargar(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [usuario, cargar]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={textos.notificaciones.abrir(sinLeer)}
      onPress={() => router.push('/notificaciones')}
      hitSlop={8}
      style={estilos.boton}
    >
      <Ionicons name="notifications-outline" size={26} color={tokens.color.texto} />
      {sinLeer > 0 ? (
        <View style={estilos.insignia} importantForAccessibility="no-hide-descendants">
          <Texto style={estilos.numero}>{sinLeer > 9 ? '9+' : sinLeer}</Texto>
        </View>
      ) : null}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  insignia: {
    position: 'absolute',
    top: 4,
    right: 2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: tokens.color.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numero: { color: tokens.color.tarjeta, fontSize: 11, lineHeight: 14, fontFamily: fuente.negrita },
});
