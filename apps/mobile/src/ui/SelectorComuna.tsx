import { COMUNAS_RM, textos, tokens, type Comuna } from '@apatapo/shared';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton } from './Boton';
import { Campo } from './Campo';
import { Texto } from './Texto';
import { fuente } from './fuentes';

const sinTildes = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

type Props = { valor: Comuna | null; onCambio: (c: Comuna) => void; error?: string | null };

export function SelectorComuna({ valor, onCambio, error }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const filtradas = useMemo(
    () => COMUNAS_RM.filter((c) => sinTildes(c).includes(sinTildes(busqueda))),
    [busqueda],
  );

  return (
    <View style={{ gap: tokens.espacio.xs }}>
      <Texto variante="secundario">{textos.onboarding.comuna}</Texto>
      <Boton
        variante="secundario"
        titulo={valor ?? textos.onboarding.elegirComuna}
        onPress={() => setAbierto(true)}
      />
      {error ? <Texto variante="error">{error}</Texto> : null}
      <Modal visible={abierto} animationType="slide" onRequestClose={() => setAbierto(false)}>
        <SafeAreaView style={estilos.modal}>
          <Campo
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder={textos.onboarding.buscarComuna}
            autoFocus
          />
          <FlatList
            data={filtradas}
            keyExtractor={(c) => c}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item === valor }}
                style={estilos.opcion}
                onPress={() => {
                  onCambio(item);
                  setAbierto(false);
                  setBusqueda('');
                }}
              >
                <Texto style={item === valor ? estilos.seleccionada : undefined}>{item}</Texto>
              </Pressable>
            )}
          />
          <Boton
            variante="texto"
            titulo={textos.general.cancelar}
            onPress={() => setAbierto(false)}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  modal: {
    flex: 1,
    padding: tokens.espacio.lg,
    gap: tokens.espacio.md,
    backgroundColor: tokens.color.fondo,
  },
  opcion: {
    minHeight: 48,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: tokens.color.borde,
  },
  seleccionada: { color: tokens.color.acento, fontFamily: fuente.negrita },
});
