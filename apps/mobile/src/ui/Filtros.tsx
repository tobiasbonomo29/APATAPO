import { textos, tokens } from '@apatapo/shared';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import type { Categoria } from '../datos/tipos';
import { haptica } from '../lib/haptica';
import { Texto } from './Texto';
import { fuente } from './fuentes';

const OPCIONES: { valor: Categoria | null; etiqueta: string }[] = [
  { valor: null, etiqueta: textos.mapa.filtros.todo },
  { valor: 'cafe', etiqueta: textos.mapa.filtros.cafe },
  { valor: 'comida', etiqueta: textos.mapa.filtros.comida },
  { valor: 'bienestar', etiqueta: textos.mapa.filtros.bienestar },
];

export function Filtros({
  valor,
  onCambio,
}: {
  valor: Categoria | null;
  onCambio: (c: Categoria | null) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={estilos.fila}
    >
      {OPCIONES.map((o) => {
        const activo = o.valor === valor;
        return (
          <Pressable
            key={o.etiqueta}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            onPress={() => {
              haptica.seleccion();
              onCambio(o.valor);
            }}
            style={[estilos.chip, activo && estilos.activo]}
          >
            <Texto style={activo ? estilos.textoActivo : undefined}>{o.etiqueta}</Texto>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  fila: { gap: tokens.espacio.sm, paddingVertical: tokens.espacio.xs },
  chip: {
    minHeight: 44,
    paddingHorizontal: tokens.espacio.md,
    borderRadius: tokens.radio.pill,
    borderWidth: 1.5,
    borderColor: tokens.color.borde,
    backgroundColor: tokens.color.tarjeta,
    justifyContent: 'center',
  },
  activo: { backgroundColor: tokens.color.noche, borderColor: tokens.color.noche },
  textoActivo: { color: tokens.color.textoSobreNoche, fontFamily: fuente.negrita },
});
