import * as Application from 'expo-application';
import { Platform } from 'react-native';
import { supabase } from '../lib/supabase';

/** Identificador estable del teléfono para la regla "un dispositivo por cuenta". */
async function idDispositivo(): Promise<string | null> {
  if (Platform.OS === 'ios') return Application.getIosIdForVendorAsync();
  if (Platform.OS === 'android') return Application.getAndroidId();
  return null;
}

export async function registrarDispositivo(): Promise<void> {
  const id = await idDispositivo();
  if (!id) return;
  const { error } = await supabase.rpc('registrar_dispositivo', {
    p_device_id: `${Platform.OS}:${id}`,
  });
  if (error) console.warn('registrar_dispositivo', error.message);
}
