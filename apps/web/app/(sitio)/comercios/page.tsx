import { textos } from '@apatapo/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { leerReglas } from '../../../lib/reglas';
import { IconoAjustes, IconoCheck, IconoCodigo, IconoGrafico, IconoMapa } from '../../_ui/Iconos';
import { PanelComercioMock } from '../../_ui/Mockups';

const t = textos.web.sitio.comercios;

export const metadata: Metadata = {
  title: `${t.etiqueta} · ${textos.general.nombreApp}`,
  description: t.texto,
};

export const revalidate = 3600;

const REGISTRO = {
  pathname: '/ingresar',
  query: { siguiente: '/panel/registro', nuevo: '1' },
} as const;

const ICONOS_BENEFICIOS = [IconoMapa, IconoAjustes, IconoCodigo, IconoGrafico];

export default async function Comercios() {
  const reglas = await leerReglas();
  const reglasConCifra = reglas
    ? [
        textos.web.sitio.reglas.frecuencia(reglas.frecuenciaCanjeDias),
        textos.web.sitio.reglas.codigo(reglas.codigoMinutos),
      ]
    : [];

  return (
    <main className="sitio-main">
      <section className="hero hero-comercios">
        <div className="contenedor hero-grilla">
          <div className="hero-texto">
            <p className="etiqueta">{t.etiqueta}</p>
            <h1>
              {t.titulo} <mark>{t.tituloDestacado}</mark>
            </h1>
            <p className="hero-bajada">{t.texto}</p>
            <div className="hero-ctas">
              <Link href={REGISTRO} className="btn btn-primario btn-grande">
                {t.cta}
              </Link>
              <Link href="/panel" className="btn btn-contorno btn-grande">
                {t.ctaSecundario}
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-mancha" aria-hidden="true" />
            <PanelComercioMock />
          </div>
        </div>
      </section>

      <section className="seccion" aria-labelledby="titulo-beneficios">
        <div className="contenedor">
          <p className="etiqueta">{t.beneficios.etiqueta}</p>
          <h2 id="titulo-beneficios" className="seccion-titulo">
            {t.beneficios.titulo}
          </h2>
          <ul className="grilla-pasos">
            {t.beneficios.lista.map((b, i) => {
              const Icono = ICONOS_BENEFICIOS[i] ?? IconoCheck;
              return (
                <li key={b.titulo} className="paso">
                  <span className="paso-icono">
                    <Icono />
                  </span>
                  <h3>{b.titulo}</h3>
                  <p>{b.texto}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="seccion seccion-suave" aria-labelledby="titulo-pasos-comercio">
        <div className="contenedor">
          <p className="etiqueta">{t.pasos.etiqueta}</p>
          <h2 id="titulo-pasos-comercio" className="seccion-titulo">
            {t.pasos.titulo}
          </h2>
          <ol className="linea-pasos">
            {t.pasos.lista.map((p, i) => (
              <li key={p.titulo}>
                <span className="linea-numero">{i + 1}</span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="seccion seccion-noche" aria-labelledby="titulo-control">
        <div className={`contenedor${reglasConCifra.length > 0 ? ' dos-columnas' : ''}`}>
          <div>
            <p className="etiqueta etiqueta-lima">{t.control.etiqueta}</p>
            <h2 id="titulo-control" className="seccion-titulo">
              {t.control.titulo}
            </h2>
            <ul className="lista-check">
              {t.control.lista.map((p) => (
                <li key={p}>
                  <IconoCheck />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          {reglasConCifra.length > 0 ? (
            <ul className="grilla-reglas grilla-reglas-oscura">
              {reglasConCifra.map((r) => (
                <li key={r.titulo} className="regla">
                  <strong className="regla-cifra">{r.cifra}</strong>
                  <span className="regla-titulo">{r.titulo}</span>
                  <p>{r.texto}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <section className="seccion" aria-labelledby="titulo-preguntas-comercio">
        <div className="contenedor angosto-sitio">
          <p className="etiqueta">{textos.web.sitio.preguntas.etiqueta}</p>
          <h2 id="titulo-preguntas-comercio" className="seccion-titulo">
            {textos.web.sitio.preguntas.titulo}
          </h2>
          <div className="preguntas">
            {t.preguntas.map((q) => (
              <details key={q.p}>
                <summary>{q.p}</summary>
                <p>{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="seccion" aria-labelledby="titulo-cta-comercio">
        <div className="contenedor">
          <div className="cta-final">
            <h2 id="titulo-cta-comercio">{t.ctaFinal.titulo}</h2>
            <p>{t.ctaFinal.texto}</p>
            <Link href={REGISTRO} className="btn btn-primario btn-grande">
              {t.cta}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
