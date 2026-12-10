import AsyncStorage from '@react-native-async-storage/async-storage';
import { textos, tokens } from '@apatapo/shared';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { supabase } from '../lib/supabase';

const CLAVE_TOKEN = 'apatapo.tokenPush';
const CANAL = 'avisos';

export type EstadoPush = 'concedido' | 'pendiente' | 'denegado' | 'no_disponible';

// Con la app abierta, el aviso se muestra igual (la campana de Inicio también se actualiza).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const projectId = (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)
  ?.projectId;

export async function estadoPush(): Promise<EstadoPush> {
  if (Platform.OS === 'web') return 'no_disponible';
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return 'concedido';
  return p.canAskAgain ? 'pendiente' : 'denegado';
}

/**
 * Registra el token de este teléfono para la cuenta actual. Con `preguntar` en false no
 * muestra el diálogo del sistema (se usa al abrir la app si el permiso ya está dado).
 */
export async function activarPush(preguntar: boolean): Promise<EstadoPush> {
  let estado = await estadoPush();
  if (estado === 'no_disponible') return estado;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: textos.notificaciones.canal,
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: tokens.color.acento,
    });
  }

  if (estado === 'pendiente' && preguntar) {
    const r = await Notifications.requestPermissionsAsync();
    estado = r.granted ? 'concedido' : r.canAskAgain ? 'pendiente' : 'denegado';
  }
  if (estado !== 'concedido') return estado;

  if (!projectId) {
    // Sin proyecto de EAS configurado no hay token de Expo (por ejemplo, en desarrollo local).
    console.warn('push: falta extra.eas.projectId en app.config.ts');
    return estado;
  }

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await supabase.rpc('registrar_token_push', {
      p_token: token,
      p_plataforma: Platform.OS,
    });
    if (!error) await AsyncStorage.setItem(CLAVE_TOKEN, token);
  } catch (e) {
    console.warn('push', e);
  }
  return estado;
}

/** Al cerrar sesión: este teléfono deja de recibir los avisos de la cuenta. */
export async function desactivarPush(): Promise<void> {
  const token = await AsyncStorage.getItem(CLAVE_TOKEN);
  if (!token) return;
  await supabase.rpc('eliminar_token_push', { p_token: token });
  await AsyncStorage.removeItem(CLAVE_TOKEN);
}

export const abrirAjustes = () => Linking.openSettings();
