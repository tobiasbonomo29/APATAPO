import { textos, tokens } from '@apatapo/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ComercioResumen } from '../datos/tipos';
import { IconoCategoria } from './IconoCategoria';
import { Texto } from './Texto';
import { fuente } from './fuentes';

export function TarjetaComercio({
  comercio,
  onPress,
  saldo,
}: {
  comercio: ComercioResumen;
  onPress: () => void;
  /** Si se pasa, indica si el premio más barato ya está al alcance. */
  saldo?: number;
}) {
  const precio = comercio.precio_desde;
  const alcanza = saldo != null && precio != null && saldo >= precio;
  const faltan = saldo != null && precio != null && saldo < precio ? precio - saldo : null;
  const detalle = [
    comercio.precio_desde != null
      ? textos.mapa.desde(comercio.precio_desde)
      : textos.mapa.sinPremios,
    comercio.abierto ? textos.mapa.abierto : textos.mapa.cerrado,
    comercio.distancia_m != null ? textos.mapa.aMetros(comercio.distancia_m) : comercio.comuna,
    faltan != null ? textos.mapa.teFaltan(faltan) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${comercio.nombre}. ${alcanza ? `${textos.mapa.teAlcanza}. ` : ''}${detalle}. ${textos.mapa.verLocal}`}
      onPress={onPress}
      style={({ pressed }) => [estilos.tarjeta, pressed && { opacity: 0.85 }]}
    >
      <IconoCategoria categoria={comercio.categoria} />
      <View style={estilos.texto}>
        <View style={estilos.fila}>
          <Texto variante="subtitulo" numberOfLines={1} style={estilos.nombre}>
            {comercio.nombre}
          </Texto>
          {alcanza ? (
            <View style={estilos.alcanza}>
              <Texto style={estilos.alcanzaTexto}>{textos.mapa.teAlcanza}</Texto>
            </View>
          ) : null}
        </View>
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
  fila: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm },
  nombre: { flexShrink: 1 },
  alcanza: {
    backgroundColor: tokens.color.primario,
    borderRadius: tokens.radio.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  alcanzaTexto: {
    fontFamily: fuente.negrita,
    fontSize: 12,
    color: tokens.color.textoSobrePrimario,
  },
  ver: { fontSize: 28, color: tokens.color.acento },
});
