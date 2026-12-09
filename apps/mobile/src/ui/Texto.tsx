import { tokens } from '@apatapo/shared';
import { StyleSheet, Text, type TextProps } from 'react-native';

type Variante = 'titulo' | 'subtitulo' | 'cuerpo' | 'secundario' | 'pequeno' | 'error';

export function Texto({
  variante = 'cuerpo',
  style,
  ...props
}: TextProps & { variante?: Variante }) {
  return (
    <Text
      accessibilityRole={variante === 'titulo' ? 'header' : undefined}
      style={[estilos.base, estilos[variante], style]}
      {...props}
    />
  );
}

const estilos = StyleSheet.create({
  base: { color: tokens.color.texto, fontSize: tokens.tipografia.cuerpo },
  titulo: { fontSize: tokens.tipografia.titulo, fontWeight: '800', letterSpacing: -0.5 },
  subtitulo: { fontSize: tokens.tipografia.subtitulo, fontWeight: '700', letterSpacing: -0.2 },
  cuerpo: {},
  secundario: { color: tokens.color.textoSecundario },
  pequeno: { color: tokens.color.textoSecundario, fontSize: tokens.tipografia.pequena },
  error: { color: tokens.color.error },
});
