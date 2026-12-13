import Ionicons from '@expo/vector-icons/Ionicons';
import { textos, tokens } from '@apatapo/shared';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { Texto } from './Texto';
import { fuente } from './fuentes';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];

/** Ícono central y los íconos de las dos etiquetas flotantes (textos en bienvenida.slides). */
type Escena = { icono: NombreIcono; iconosEtiquetas: [NombreIcono, NombreIcono] };

const ESCENAS: Escena[] = [
  { icono: 'walk', iconosEtiquetas: ['footsteps', 'add-circle'] },
  { icono: 'storefront', iconosEtiquetas: ['location', 'gift'] },
  { icono: 'trophy', iconosEtiquetas: ['podium', 'sparkles'] },
];

/** Ilustración de cada paso de la bienvenida, hecha con la paleta de marca. Decorativa. */
export function IlustracionBienvenida({ indice }: { indice: number }) {
  const escena = ESCENAS[indice] ?? ESCENAS[0]!;
  const etiquetas = textos.bienvenida.slides[indice]?.etiquetas ?? [];
  return (
    <View
      style={estilos.panel}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[estilos.anillo, estilos.anilloGrande]} />
      <View style={[estilos.anillo, estilos.anilloMedio]} />
      <View style={estilos.circulo}>
        <Ionicons name={escena.icono} size={72} color={tokens.color.noche} />
      </View>
      {etiquetas.map((texto, i) => (
        <View key={texto} style={[estilos.chip, i === 0 ? estilos.chipArriba : estilos.chipAbajo]}>
          <Ionicons name={escena.iconosEtiquetas[i]} size={16} color={tokens.color.acento} />
          <Texto style={estilos.chipTexto}>{texto}</Texto>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  panel: {
    height: 300,
    borderRadius: tokens.radio.xl,
    backgroundColor: tokens.color.noche,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  anillo: {
    position: 'absolute',
    borderRadius: tokens.radio.pill,
    borderWidth: 1.5,
    borderColor: 'rgba(198, 244, 50, 0.18)',
  },
  anilloGrande: { width: 300, height: 300 },
  anilloMedio: { width: 210, height: 210 },
  circulo: {
    width: 136,
    height: 136,
    borderRadius: tokens.radio.pill,
    backgroundColor: tokens.color.primario,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: tokens.color.tarjeta,
    borderRadius: tokens.radio.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  chipArriba: { top: 36, left: 20 },
  chipAbajo: { bottom: 36, right: 20 },
  chipTexto: { fontFamily: fuente.negrita, fontSize: 14 },
});
