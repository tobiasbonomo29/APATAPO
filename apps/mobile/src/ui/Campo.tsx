import { tokens } from '@apatapo/shared';
import type { ComponentRef, Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Texto } from './Texto';

export type RefCampo = ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  etiqueta?: string;
  error?: string | null | undefined;
  ref?: Ref<RefCampo>;
};

export function Campo({ etiqueta, error, style, ref, ...props }: Props) {
  return (
    <View style={estilos.contenedor}>
      {etiqueta ? <Texto variante="secundario">{etiqueta}</Texto> : null}
      <TextInput
        ref={ref}
        accessibilityLabel={etiqueta ?? props.placeholder}
        placeholderTextColor={tokens.color.textoSecundario}
        style={[estilos.input, error ? estilos.inputError : null, style]}
        {...props}
      />
      {error ? (
        <Texto variante="error" accessibilityLiveRegion="polite">
          {error}
        </Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { gap: tokens.espacio.xs },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: tokens.color.borde,
    borderRadius: tokens.radio.md,
    paddingHorizontal: tokens.espacio.md,
    fontSize: tokens.tipografia.subtitulo,
    color: tokens.color.texto,
    backgroundColor: tokens.color.tarjeta,
  },
  inputError: { borderColor: tokens.color.error, backgroundColor: tokens.color.errorSuave },
});
