import { textos, tokens } from '@apatapo/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ComercioResumen } from '../datos/tipos';
import { IconoCategoria } from './IconoCategoria';
import { Texto } from './Texto';

export function TarjetaComercio({
  comercio,
  onPress,
}: {
  comercio: ComercioResumen;
  onPress: () => void;
}) {
  const detalle = [
    comercio.precio_desde != null
      ? textos.mapa.desde(comercio.precio_desde)
      : textos.mapa.sinPremios,
    comercio.abierto ? textos.mapa.abierto : textos.mapa.cerrado,
    comercio.distancia_m != null ? textos.mapa.aMetros(comercio.distancia_m) : comercio.comuna,
  ].join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${comercio.nombre}. ${detalle}. ${textos.mapa.verLocal}`}
      onPress={onPress}
      style={({ pressed }) => [estilos.tarjeta, pressed && { opacity: 0.85 }]}
    >
      <IconoCategoria categoria={comercio.categoria} />
      <View style={estilos.texto}>
        <Texto variante="subtitulo" numberOfLines={1}>
          {comercio.nombre}
        </Texto>
        <Texto variante="secundario" numberOfLines={1}>
          {comercio.direccion}
        </Texto>
        <Texto variante="pequeno">{detalle}</Texto>
      </View>
      <Texto style={estilos.ver}>›</Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: tokens.color.tarjeta,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.borde,
    padding: tokens.espacio.md,
    gap: tokens.espacio.md,
    minHeight: 72,
  },
  texto: { flex: 1, gap: 2 },
  ver: { fontSize: 28, color: tokens.color.acento },
});
