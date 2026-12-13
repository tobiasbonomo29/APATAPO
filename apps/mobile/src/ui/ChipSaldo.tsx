import { textos, tokens } from '@apatapo/shared';
import { StyleSheet, View } from 'react-native';
import { Texto } from './Texto';
import { fuente } from './fuentes';

export function ChipSaldo({ saldo }: { saldo: number }) {
  return (
    <View
      style={estilos.chip}
      accessible
      accessibilityLabel={`${textos.inicio.saldo}: ${textos.general.patas(saldo)}`}
    >
      <Texto style={estilos.texto}>{textos.general.patas(saldo)}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  chip: {
    backgroundColor: tokens.color.primario,
    borderRadius: tokens.radio.pill,
    paddingHorizontal: tokens.espacio.md,
    minHeight: 36,
    justifyContent: 'center',
  },
  texto: { color: tokens.color.textoSobrePrimario, fontFamily: fuente.display },
});
