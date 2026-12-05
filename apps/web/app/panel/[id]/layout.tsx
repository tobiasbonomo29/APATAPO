import { textos } from '@apatapo/shared';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { salir } from '../../ingresar/acciones';
import { panelComercio } from './datos';

const t = textos.web.panel;

export default async function PanelComercioLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const c = await panelComercio(id);
  const base = `/panel/${id}`;
  const menu: { href: string; texto: string }[] = [
    { href: base, texto: t.menu.validar },
    ...(c.rol === 'dueno'
      ? [
          { href: `${base}/premios`, texto: t.menu.premios },
          { href: `${base}/metricas`, texto: t.menu.metricas },
          { href: `${base}/equipo`, texto: t.menu.equipo },
          { href: `${base}/local`, texto: t.menu.local },
        ]
      : []),
  ];
  const aviso = c.estado === 'aprobado' ? null : t[c.estado];

  return (
    <>
      <header className="barra">
        <strong>
          {c.nombre} · {t.roles[c.rol]}
        </strong>
        <form action={salir}>
          <button type="submit" className="secundario">
            {textos.web.ingresar.salir}
          </button>
        </form>
      </header>
      {menu.length > 1 ? (
        <nav className="menu" aria-label={t.titulo}>
          {menu.map((m) => (
            <Link key={m.href} href={m.href as Route}>
              {m.texto}
            </Link>
          ))}
        </nav>
      ) : null}
      <main>
        {aviso ? (
          <p className="aviso aviso-info" role="status">
            {aviso}
          </p>
        ) : null}
        {children}
      </main>
    </>
  );
}
