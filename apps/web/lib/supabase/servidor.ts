import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { entorno } from '../entorno';

/** Cliente de Supabase con la sesión de la persona (cookies), para Server Components y acciones. */
export async function supabaseServidor() {
  const almacen = await cookies();
  return createServerClient(entorno.supabaseUrl, entorno.supabaseKey, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) almacen.set(name, value, options);
        } catch {
          // En Server Components no se pueden escribir cookies; el proxy refresca la sesión.
        }
      },
    },
  });
}
