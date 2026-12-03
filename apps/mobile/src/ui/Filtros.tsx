import { textos, tokens } from '@apatapo/shared';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import type { Categoria } from '../datos/tipos';
import { Texto } from './Texto';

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
            onPress={() => onCambio(o.valor)}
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
    backgroundColor: tokens.color.fondo,
    justifyContent: 'center',
  },
  activo: { backgroundColor: tokens.color.primario, borderColor: tokens.color.primario },
  textoActivo: { color: tokens.color.textoSobrePrimario, fontWeight: '600' },
});
