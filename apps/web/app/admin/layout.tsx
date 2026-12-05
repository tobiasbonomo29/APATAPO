import { textos } from '@apatapo/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { supabaseServidor } from '../../lib/supabase/servidor';
import { salir } from '../ingresar/acciones';

const t = textos.web.admin;

const MENU: { href: Route; texto: string }[] = [
  { href: '/admin', texto: t.menu.resumen },
  { href: '/admin/comercios', texto: t.menu.comercios },
  { href: '/admin/desafios', texto: t.menu.desafios },
  { href: '/admin/alertas', texto: t.menu.alertas },
  { href: '/admin/usuarios', texto: t.menu.usuarios },
  { href: '/admin/canjes', texto: t.menu.canjes },
  { href: '/admin/parametros', texto: t.menu.parametros },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await supabaseServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/ingresar?siguiente=/admin&modo=clave');

  const { data: esAdmin } = await supabase.rpc('es_admin');

  return (
    <>
      <header className="barra">
        <strong>
          {textos.general.nombreApp} · {t.titulo}
        </strong>
        <form action={salir}>
          <button type="submit" className="secundario">
            {textos.web.ingresar.salir}
          </button>
        </form>
      </header>
      {esAdmin ? (
        <>
          <nav className="menu" aria-label={t.titulo}>
            {MENU.map((m) => (
              <Link key={m.href} href={m.href}>
                {m.texto}
              </Link>
            ))}
          </nav>
          <main>{children}</main>
        </>
      ) : (
        <main>
          <p className="aviso aviso-error" role="alert">
            {t.noAutorizado}
          </p>
        </main>
      )}
    </>
  );
}
