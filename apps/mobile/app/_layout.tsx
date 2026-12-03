import { tokens } from '@apatapo/shared';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SesionProvider, useSesion } from '../src/auth/SesionProvider';
import { SaludProvider, useSalud } from '../src/salud/SaludProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SesionProvider>
        <SaludProvider>
          <StatusBar style="dark" />
          <Navegacion />
        </SaludProvider>
      </SesionProvider>
    </SafeAreaProvider>
  );
}

const opcionesConVolver = {
  headerShown: true,
  headerTitle: '',
  headerShadowVisible: false,
  headerTintColor: tokens.color.primario,
  headerBackButtonDisplayMode: 'minimal' as const,
};

/**
 * Flujo de entrada: bienvenida y login → datos (18+) → permiso de pasos → pestañas.
 * Cada grupo de rutas solo es accesible cuando corresponde.
 */
function Navegacion() {
  const { cargando, sesion, perfil } = useSesion();
  const salud = useSalud();

  if (cargando || (sesion && salud.cargando)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: tokens.color.fondo }}>
        <ActivityIndicator color={tokens.color.primario} size="large" />
      </View>
    );
  }

  const conSesion = Boolean(sesion);
  const conDatos = Boolean(perfil?.fecha_nacimiento);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!conSesion}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={conSesion && !conDatos}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={conSesion && conDatos && !salud.listo}>
        <Stack.Screen name="permiso-salud" />
      </Stack.Protected>
      <Stack.Protected guard={conSesion && conDatos && salud.listo}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="comercio/[id]" options={opcionesConVolver} />
        <Stack.Screen name="canje/[id]" options={{ ...opcionesConVolver, gestureEnabled: false }} />
        <Stack.Screen name="verificar-celular" options={opcionesConVolver} />
        <Stack.Screen name="historial-patas" options={opcionesConVolver} />
        <Stack.Screen name="historial-canjes" options={opcionesConVolver} />
        <Stack.Screen name="notificaciones" options={opcionesConVolver} />
      </Stack.Protected>
    </Stack>
  );
}
