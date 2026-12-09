import { tokens } from '@apatapo/shared';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Texto } from './Texto';

export function Tarjeta({ titulo, children }: { titulo?: string; children: ReactNode }) {
  return (
    <View style={estilos.tarjeta}>
      {titulo ? <Texto variante="subtitulo">{titulo}</Texto> : null}
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: tokens.color.tarjeta,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.borde,
    padding: tokens.espacio.md + 4,
    gap: tokens.espacio.sm,
  },
});
