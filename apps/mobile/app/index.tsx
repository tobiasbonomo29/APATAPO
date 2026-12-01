import { textos, tokens } from '@apatapo/shared';
import Constants from 'expo-constants';
import { StyleSheet, Text, View } from 'react-native';

export default function Inicio() {
  const entorno = String(Constants.expoConfig?.extra?.entorno ?? 'development');

  return (
    <View style={estilos.contenedor}>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {textos.general.nombreApp}
      </Text>
      {entorno !== 'production' && <Text style={estilos.entorno}>Entorno: {entorno}</Text>}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: tokens.color.fondo,
    padding: tokens.espacio.lg,
  },
  titulo: {
    color: tokens.color.texto,
    fontSize: tokens.tipografia.titulo,
    fontWeight: '700',
  },
  entorno: {
    marginTop: tokens.espacio.sm,
    color: tokens.color.textoSecundario,
    fontSize: tokens.tipografia.cuerpo,
  },
});
