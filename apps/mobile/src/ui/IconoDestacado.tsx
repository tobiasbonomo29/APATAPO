import Ionicons from '@expo/vector-icons/Ionicons';
import { tokens } from '@apatapo/shared';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];

/** Ícono grande sobre círculo lima con halo, para pantallas de permiso y estados. Decorativo. */
export function IconoDestacado({
  icono,
  tono = 'primario',
}: {
  icono: NombreIcono;
  tono?: 'primario' | 'alerta';
}) {
  const fondo = tono === 'alerta' ? tokens.color.errorSuave : tokens.color.primario;
  const halo = tono === 'alerta' ? '#FFF1EB' : tokens.color.primarioSuave;
  return (
    <View
      style={[estilos.halo, { backgroundColor: halo }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[estilos.circulo, { backgroundColor: fondo }]}>
        <Ionicons
          name={icono}
          size={48}
          color={tono === 'alerta' ? tokens.color.error : tokens.color.noche}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  halo: {
    width: 144,
    height: 144,
    borderRadius: 72,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  circulo: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
