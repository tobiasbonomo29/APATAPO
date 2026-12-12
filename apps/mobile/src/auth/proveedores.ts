import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';
import { entorno } from '../lib/entorno';
import { enExpoGo } from '../lib/expoGo';
import { supabase } from '../lib/supabase';

export class LoginCancelado extends Error {}

/** Sign in with Apple nativo (solo iOS). Supabase valida el id token y el nonce. */
export async function loginConApple(): Promise<void> {
  const nonce = Crypto.randomUUID();
  const nonceHash = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
  let credencial: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credencial = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME],
      nonce: nonceHash,
    });
  } catch (e) {
    if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') throw new LoginCancelado();
    throw e;
  }
  if (!credencial.identityToken) throw new Error('Apple no devolvió identityToken');

  const { error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credencial.identityToken,
    nonce,
  });
  if (error) throw error;
}

export async function appleDisponible(): Promise<boolean> {
  // En Expo Go el token sale con el bundle id de Expo Go y Supabase lo rechazaría.
  if (enExpoGo) return false;
  return Platform.OS === 'ios' && (await AppleAuthentication.isAvailableAsync());
}

let googleConfigurado = false;

/** Google Sign-In nativo. Se carga bajo demanda para no romper builds sin el módulo. */
export async function loginConGoogle(): Promise<void> {
  const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } =
    await import('@react-native-google-signin/google-signin');
  if (!googleConfigurado) {
    GoogleSignin.configure({
      webClientId: entorno.googleWebClientId,
      ...(entorno.googleIosClientId ? { iosClientId: entorno.googleIosClientId } : {}),
    });
    googleConfigurado = true;
  }

  try {
    await GoogleSignin.hasPlayServices();
    const respuesta = await GoogleSignin.signIn();
    if (!isSuccessResponse(respuesta)) throw new LoginCancelado();
    const token = respuesta.data.idToken;
    if (!token) throw new Error('Google no devolvió idToken');
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token });
    if (error) throw error;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) throw new LoginCancelado();
    throw e;
  }
}

export function googleDisponible(): boolean {
  return !enExpoGo && Boolean(entorno.googleWebClientId);
}

/** Envía el OTP por SMS. `celular` en E.164 (+569XXXXXXXX). */
export async function enviarCodigo(celular: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({ phone: celular });
  if (error) throw error;
}

export async function verificarCodigo(celular: string, codigo: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ phone: celular, token: codigo, type: 'sms' });
  if (error) throw error;
}

/** Elimina la cuenta (Edge Function eliminar-cuenta) y cierra la sesión local. */
export async function eliminarCuenta(): Promise<void> {
  const { error } = await supabase.functions.invoke('eliminar-cuenta', { method: 'POST' });
  if (error) throw error;
  await supabase.auth.signOut({ scope: 'local' });
}
