import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { entorno } from '../entorno';

/** Refresca la sesión en cada request y redirige a /ingresar las rutas protegidas sin sesión. */
export async function actualizarSesion(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(entorno.supabaseUrl, entorno.supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) respuesta.cookies.set(name, value, options);
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const protegida = /^\/(admin|panel)(\/|$)/.test(request.nextUrl.pathname);
  if (!user && protegida) {
    const url = request.nextUrl.clone();
    url.pathname = '/ingresar';
    const admin = request.nextUrl.pathname.startsWith('/admin');
    url.search = `?siguiente=${encodeURIComponent(request.nextUrl.pathname)}${admin ? '&modo=clave' : ''}`;
    return NextResponse.redirect(url);
  }
  return respuesta;
}
