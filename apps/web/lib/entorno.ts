/**
 * Variables públicas de la web. La clave publishable está protegida por RLS y por las
 * verificaciones de rol de cada función; la service role nunca se usa en la web.
 */
function leer(nombre: string, valor: string | undefined): string {
  if (!valor)
    throw new Error(`Falta la variable ${nombre}. Copia apps/web/.env.example a .env.local.`);
  return valor;
}

export const entorno = {
  supabaseUrl: leer('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: leer(
    'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ),
};
