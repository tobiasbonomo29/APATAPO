import { tokens } from '@apatapo/shared';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SesionProvider, useSesion } from '../src/auth/SesionProvider';
import { conObservabilidad } from '../src/lib/observabilidad';
import { SaludProvider, useSalud } from '../src/salud/SaludProvider';
import { archivosDeFuentes, fuente } from '../src/ui/fuentes';

// La pantalla de carga queda visible hasta que estén las tipografías de marca.
void SplashScreen.preventAutoHideAsync();

export default conObservabilidad(RootLayout);

function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts(archivosDeFuentes);
  const listo = fuentesListas || Boolean(errorFuentes);

  useEffect(() => {
    if (listo) void SplashScreen.hideAsync();
  }, [listo]);

  // Si las fuentes fallan, la app sigue con las del sistema.
  if (!listo) return null;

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

// El título lo pone cada pantalla con <Stack.Screen options={{ title }} />.
const opcionesConVolver = {
  headerShown: true,
  headerShadowVisible: false,
  headerTintColor: tokens.color.texto,
  headerStyle: { backgroundColor: tokens.color.fondo },
  headerTitleStyle: { fontFamily: fuente.tituloMedio, fontSize: 17 },
  headerBackButtonDisplayMode: 'minimal' as const,
};

/**
 * Flujo de entrada: bienvenida y login → datos (18+) → permiso de pasos → pestañas.
 * Cada grupo de rutas solo es accesible cuando corresponde.
 */
function Navegacion() {
  const { cargando, sesion, perfil } = useSesion();
  const salud = useSalud();

  useAbrirDesdeAviso(
    !cargando && Boolean(sesion) && Boolean(perfil?.fecha_nacimiento) && salud.listo,
  );

  if (cargando || (sesion && salud.cargando)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: tokens.color.fondo }}>
        <ActivityIndicator color={tokens.color.acento} size="large" />
      </View>
    );
  }

  const conSesion = Boolean(sesion);
  const conDatos = Boolean(perfil?.fecha_nacimiento);
  const enApp = conSesion && conDatos && salud.listo;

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
      <Stack.Protected guard={enApp}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="comercio/[id]" options={{ ...opcionesConVolver, headerTitle: '' }} />
        <Stack.Screen
          name="canje/[id]"
          options={{ ...opcionesConVolver, headerTitle: '', gestureEnabled: false }}
        />
        <Stack.Screen
          name="verificar-celular"
          options={{ ...opcionesConVolver, headerTitle: '' }}
        />
        <Stack.Screen name="historial-patas" options={opcionesConVolver} />
        <Stack.Screen name="historial-canjes" options={opcionesConVolver} />
        <Stack.Screen name="notificaciones" options={opcionesConVolver} />
      </Stack.Protected>
    </Stack>
  );
}

/** Al tocar un aviso push, abre la lista de notificaciones (también con la app cerrada). */
function useAbrirDesdeAviso(listo: boolean) {
  const respuesta = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!listo || !respuesta) return;
    if (respuesta.notification.request.content.data?.url === '/notificaciones') {
      router.push('/notificaciones');
      void Notifications.clearLastNotificationResponseAsync();
    }
  }, [listo, respuesta]);
}
