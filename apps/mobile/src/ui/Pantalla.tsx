import { tokens } from '@apatapo/shared';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  children: ReactNode;
  /** Contenido fijo abajo (botones de acción). */
  pie?: ReactNode;
  refreshControl?: ScrollViewProps['refreshControl'];
  centrado?: boolean;
};

export function Pantalla({ children, pie, refreshControl, centrado }: Props) {
  return (
    <SafeAreaView style={estilos.area} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={estilos.area}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[estilos.contenido, centrado && estilos.centrado]}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
        {pie ? <View style={estilos.pie}>{pie}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  area: { flex: 1, backgroundColor: tokens.color.fondo },
  contenido: { padding: tokens.espacio.lg, gap: tokens.espacio.md, flexGrow: 1 },
  centrado: { justifyContent: 'center' },
  pie: { padding: tokens.espacio.lg, gap: tokens.espacio.sm },
});
