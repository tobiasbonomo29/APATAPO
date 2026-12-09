import { tokens } from '@apatapo/shared';
import { StyleSheet, View } from 'react-native';

export function BarraProgreso({
  valor,
  max,
  etiqueta,
}: {
  valor: number;
  max: number;
  etiqueta: string;
}) {
  const p = max > 0 ? Math.min(valor / max, 1) : 0;
  return (
    <View
      style={estilos.fondo}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={etiqueta}
      accessibilityValue={{ min: 0, max, now: Math.min(valor, max) }}
    >
      <View style={[estilos.relleno, { width: `${p * 100}%` }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  fondo: {
    height: 14,
    borderRadius: 7,
    backgroundColor: tokens.color.superficie,
    overflow: 'hidden',
  },
  relleno: {
    height: '100%',
    backgroundColor: tokens.color.primario,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: tokens.color.noche,
  },
});
