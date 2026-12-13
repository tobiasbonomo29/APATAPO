import Ionicons from '@expo/vector-icons/Ionicons';
import { tokens } from '@apatapo/shared';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Categoria } from '../datos/tipos';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];

/** Ícono y color de fondo por categoría. Los fondos son suaves para que el ícono noche contraste. */
export const estiloCategoria: Record<Categoria, { icono: NombreIcono; fondo: string }> = {
  cafe: { icono: 'cafe', fondo: '#F6E7D3' },
  comida: { icono: 'restaurant', fondo: '#FFE3D6' },
  bienestar: { icono: 'leaf', fondo: tokens.color.primarioSuave },
  otro: { icono: 'storefront', fondo: '#E3E8F2' },
};

/** Avatar cuadrado con el ícono de la categoría del comercio. Decorativo. */
export function IconoCategoria({
  categoria,
  tamano = 48,
}: {
  categoria: Categoria;
  tamano?: number;
}) {
  const e = estiloCategoria[categoria] ?? estiloCategoria.otro;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        estilos.base,
        { width: tamano, height: tamano, borderRadius: tamano * 0.3, backgroundColor: e.fondo },
      ]}
    >
      <Ionicons name={e.icono} size={tamano * 0.5} color={tokens.color.noche} />
    </View>
  );
}

const estilos = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
