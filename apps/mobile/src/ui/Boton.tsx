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
          color={variante === 'primario' ? tokens.color.textoSobrePrimario : tokens.color.primario}
        />
      ) : (
        <Text style={[estilosTexto.base, estilosTexto[variante]]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: tokens.radio.md,
    paddingHorizontal: tokens.espacio.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primario: { backgroundColor: tokens.color.primario },
  secundario: {
    backgroundColor: tokens.color.fondo,
    borderWidth: 1.5,
    borderColor: tokens.color.primario,
  },
  peligro: {
    backgroundColor: tokens.color.fondo,
    borderWidth: 1.5,
    borderColor: tokens.color.error,
  },
  texto: {},
  inactivo: { opacity: 0.5 },
  presionado: { opacity: 0.8 },
});

const estilosTexto = StyleSheet.create({
  base: { fontSize: tokens.tipografia.cuerpo, fontWeight: '600' },
  primario: { color: tokens.color.textoSobrePrimario },
  secundario: { color: tokens.color.primario },
  peligro: { color: tokens.color.error },
  texto: { color: tokens.color.primario },
});
