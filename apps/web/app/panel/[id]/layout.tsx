import { textos } from '@apatapo/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { salir } from '../../ingresar/acciones';
import { Isotipo } from '../../_ui/Logo';
import { Navegacion } from '../../_ui/Navegacion';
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
        <div className="barra-titulo">
          <Link href="/panel" aria-label={t.titulo}>
            <Isotipo tamano={36} />
          </Link>
          <div className="barra-contexto">
            <strong>{c.nombre}</strong>
            <small>{t.roles[c.rol]}</small>
          </div>
        </div>
        <form action={salir}>
          <button type="submit" className="secundario">
            {textos.web.ingresar.salir}
          </button>
        </form>
      </header>
      {menu.length > 1 ? <Navegacion etiqueta={t.titulo} items={menu} raiz={base} /> : null}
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
