/**
 * Variables públicas de la app (EXPO_PUBLIC_*). Se cargan por entorno con EAS
 * (eas env) o con apps/mobile/.env en desarrollo. Ninguna es secreta: la clave de
 * Supabase es la publishable/anon, protegida por RLS.
 */
function leer(nombre: string, valor: string | undefined): string {
  if (!valor) {
    throw new Error(`Falta la variable ${nombre}. Copia apps/mobile/.env.example a .env.`);
  }
  return valor;
}

export const entorno = {
  supabaseUrl: leer('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseKey: leer(
    'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
  googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '',
  googleIosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',
  /** Sitio público con las páginas legales y de ayuda. */
  sitioUrl: (process.env.EXPO_PUBLIC_SITIO_URL ?? 'https://apatapo-sitio.vercel.app').replace(
    /\/$/,
    '',
  ),
};
