import { tokens } from '@apatapo/shared';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { fuente } from './fuentes';

type Variante = 'primario' | 'secundario' | 'peligro' | 'texto';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  titulo: string;
  variante?: Variante;
  cargando?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Boton({
  titulo,
  variante = 'primario',
  cargando,
  disabled,
  style,
  ...props
}: Props) {
  const inactivo = Boolean(disabled || cargando);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inactivo, busy: Boolean(cargando) }}
      disabled={inactivo}
      style={({ pressed }) => [
        estilos.base,
        estilos[variante],
        inactivo && estilos.inactivo,
        pressed && estilos.presionado,
        style,
      ]}
      {...props}
    >
      {cargando ? (
        <ActivityIndicator
          color={variante === 'primario' ? tokens.color.textoSobrePrimario : tokens.color.acento}
        />
      ) : (
        <Text style={[estilosTexto.base, estilosTexto[variante]]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: 56,
    borderRadius: tokens.radio.lg,
    paddingHorizontal: tokens.espacio.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Botón lima con "borde inferior" más oscuro, como en la demo de marca.
  primario: {
    backgroundColor: tokens.color.primario,
    borderBottomWidth: 4,
    borderBottomColor: 'rgba(15, 27, 45, 0.15)',
  },
  secundario: {
    backgroundColor: tokens.color.tarjeta,
    borderWidth: 1.5,
    borderColor: tokens.color.borde,
  },
  peligro: {
    backgroundColor: tokens.color.tarjeta,
    borderWidth: 1.5,
    borderColor: tokens.color.error,
  },
  texto: {},
  inactivo: { opacity: 0.5 },
  presionado: { opacity: 0.85, transform: [{ scale: 0.98 }] },
});

const estilosTexto = StyleSheet.create({
  base: { fontSize: tokens.tipografia.cuerpo, fontFamily: fuente.negrita },
  primario: { color: tokens.color.textoSobrePrimario },
  secundario: { color: tokens.color.texto },
  peligro: { color: tokens.color.error },
  texto: { color: tokens.color.acento },
});
