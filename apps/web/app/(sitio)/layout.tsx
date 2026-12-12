import { rutasLegales, textos } from '@apatapo/shared';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '../_ui/Logo';

const t = textos.web.sitio;

const REGISTRO = {
  pathname: '/ingresar',
  query: { siguiente: '/panel/registro', nuevo: '1' },
} as const;

function Enlaces() {
  return (
    <>
      <Link href="/#como-funciona">{t.nav.comoFunciona}</Link>
      <Link href="/#desafios">{t.nav.desafios}</Link>
      <Link href="/comercios">{t.nav.comercios}</Link>
      <Link href="/#preguntas">{t.nav.preguntas}</Link>
    </>
  );
}

/** Marco del sitio público: cabecera con navegación y pie. */
export default function SitioLayout({ children }: { children: ReactNode }) {
  return (
    <div className="sitio">
      <a href="#contenido" className="saltar">
        {t.saltarAlContenido}
      </a>
      <header className="sitio-cabecera">
        <div className="contenedor sitio-cabecera-fila">
          <Link href="/" className="sitio-logo" aria-label={textos.general.nombreApp}>
            <Logo />
          </Link>
          <nav className="sitio-nav" aria-label={t.nav.principal}>
            <Enlaces />
          </nav>
          <div className="sitio-acciones">
            <Link href="/panel" className="enlace-discreto">
              {t.nav.ingresar}
            </Link>
            <Link href="/#descargar" className="btn btn-primario btn-chico">
              {t.nav.descargar}
            </Link>
          </div>
          <details className="sitio-menu-movil">
            <summary aria-label={t.nav.abrirMenu}>
              <span />
              <span />
              <span />
            </summary>
            <nav aria-label={t.nav.principal}>
              <Enlaces />
              <Link href="/panel">{t.nav.ingresar}</Link>
              <Link href="/#descargar" className="btn btn-primario">
                {t.nav.descargar}
              </Link>
            </nav>
          </details>
        </div>
      </header>

      <div id="contenido">{children}</div>

      <footer className="sitio-pie">
        <div className="contenedor sitio-pie-grilla">
          <div className="sitio-pie-marca">
            <Logo />
            <p>{t.lema}</p>
          </div>
          <nav aria-label={t.pie.producto}>
            <h2>{t.pie.producto}</h2>
            <Link href="/#como-funciona">{t.nav.comoFunciona}</Link>
            <Link href="/#desafios">{t.nav.desafios}</Link>
            <Link href="/#preguntas">{t.nav.preguntas}</Link>
          </nav>
          <nav aria-label={t.pie.empresa}>
            <h2>{t.pie.empresa}</h2>
            <Link href="/comercios">{t.nav.comercios}</Link>
            <Link href={REGISTRO}>{t.pie.registrar}</Link>
          </nav>
          <nav aria-label={t.pie.acceso}>
            <h2>{t.pie.acceso}</h2>
            <Link href="/panel">{t.pie.panelComercios}</Link>
            <Link href="/admin">{t.pie.backoffice}</Link>
          </nav>
          <nav aria-label={t.pie.legal}>
            <h2>{t.pie.legal}</h2>
            <Link href={rutasLegales.soporte}>{t.pie.ayuda}</Link>
            <Link href={rutasLegales.privacidad}>{t.pie.privacidad}</Link>
            <Link href={rutasLegales.terminos}>{t.pie.terminos}</Link>
            <Link href={rutasLegales.eliminarCuenta}>{t.pie.eliminarCuenta}</Link>
          </nav>
        </div>
        <p className="contenedor sitio-pie-legal">{t.pie.derechos(new Date().getFullYear())}</p>
      </footer>
    </div>
  );
}
