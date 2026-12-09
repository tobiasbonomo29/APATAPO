import { textos } from '@apatapo/shared';
import type { Metadata } from 'next';
import Link from 'next/link';
import { leerReglas, type Reglas } from '../../lib/reglas';
import {
  IconoCheck,
  IconoCodigo,
  IconoEscudo,
  IconoFlecha,
  IconoMapa,
  IconoPasos,
  IconoPata,
} from '../_ui/Iconos';
import { TelefonoApp } from '../_ui/Mockups';
import { Tiendas } from '../_ui/Tiendas';

const t = textos.web.sitio;

export const metadata: Metadata = {
  title: `${textos.general.nombreApp} · ${t.lema}`,
  description: t.descripcion,
};

/** Se regenera cada hora para reflejar cambios de parámetros hechos en el backoffice. */
export const revalidate = 3600;

const ICONOS_PASOS = [IconoPasos, IconoPata, IconoMapa, IconoCodigo];

function TarjetasReglas({ reglas }: { reglas: Reglas | null }) {
  if (!reglas) return <p className="seccion-texto">{t.reglas.sinDatos}</p>;
  const lista = [
    t.reglas.conversion(reglas.pasosPorPata),
    t.reglas.tope(reglas.topeDiario),
    t.reglas.racha(reglas.rachaDias, reglas.rachaPasos, reglas.rachaBono),
    t.reglas.vencimiento(reglas.vencimientoDias),
    t.reglas.frecuencia(reglas.frecuenciaCanjeDias),
    t.reglas.codigo(reglas.codigoMinutos),
  ];
  return (
    <ul className="grilla-reglas">
      {lista.map((r) => (
        <li key={r.titulo} className="regla">
          <strong className="regla-cifra">{r.cifra}</strong>
          <span className="regla-titulo">{r.titulo}</span>
          <p>{r.texto}</p>
        </li>
      ))}
    </ul>
  );
}

export default async function Inicio() {
  const reglas = await leerReglas();
  const ej = t.desafios.ejemplo;

  return (
    <main className="sitio-main">
      {/* Hero */}
      <section className="hero">
        <div className="contenedor hero-grilla">
          <div className="hero-texto">
            <p className="etiqueta">{t.hero.etiqueta}</p>
            <h1>
              {t.hero.titulo} <mark>{t.hero.tituloDestacado}</mark>
            </h1>
            <p className="hero-bajada">{t.hero.texto}</p>
            <div className="hero-ctas">
              <Link href="/#descargar" className="btn btn-primario btn-grande">
                {t.hero.ctaPrincipal}
              </Link>
              <Link href="/comercios" className="btn btn-contorno btn-grande">
                {t.hero.ctaSecundario}
              </Link>
            </div>
            <ul className="garantias">
              {t.hero.garantias.map((g) => (
                <li key={g}>
                  <IconoCheck />
                  {g}
                </li>
              ))}
            </ul>
          </div>
          <div className="hero-visual">
            <div className="hero-mancha" aria-hidden="true" />
            <TelefonoApp />
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="seccion" aria-labelledby="titulo-como">
        <div className="contenedor">
          <p className="etiqueta">{t.comoFunciona.etiqueta}</p>
          <h2 id="titulo-como" className="seccion-titulo">
            {t.comoFunciona.titulo}
          </h2>
          <ol className="grilla-pasos">
            {t.comoFunciona.pasos.map((p, i) => {
              const Icono = ICONOS_PASOS[i] ?? IconoPata;
              return (
                <li key={p.titulo} className="paso">
                  <span className="paso-icono">
                    <Icono />
                  </span>
                  <span className="paso-numero">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Reglas */}
      <section className="seccion seccion-suave" aria-labelledby="titulo-reglas">
        <div className="contenedor">
          <p className="etiqueta">{t.reglas.etiqueta}</p>
          <h2 id="titulo-reglas" className="seccion-titulo">
            {t.reglas.titulo}
          </h2>
          {reglas ? <p className="seccion-texto">{t.reglas.texto}</p> : null}
          <TarjetasReglas reglas={reglas} />
        </div>
      </section>

      {/* Desafíos */}
      <section id="desafios" className="seccion seccion-noche" aria-labelledby="titulo-desafios">
        <div className="contenedor dos-columnas">
          <div>
            <p className="etiqueta etiqueta-lima">{t.desafios.etiqueta}</p>
            <h2 id="titulo-desafios" className="seccion-titulo">
              {t.desafios.titulo}
            </h2>
            <p className="seccion-texto">{t.desafios.texto}</p>
            <ul className="lista-check">
              {t.desafios.puntos.map((p) => (
                <li key={p}>
                  <IconoCheck />
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <figure className="desafio-ejemplo">
            <figcaption>{ej.etiqueta}</figcaption>
            <strong className="desafio-titulo">{ej.titulo}</strong>
            <span>{ej.meta}</span>
            <div className="desafio-barra" aria-hidden="true">
              <span style={{ width: '68%' }} />
            </div>
            <small>{ej.progreso}</small>
            <ol className="desafio-ranking">
              {ej.ranking.map((c, i) => (
                <li key={c}>
                  <span>{i + 1}</span>
                  {c}
                </li>
              ))}
            </ol>
          </figure>
        </div>
      </section>

      {/* Privacidad */}
      <section className="seccion" aria-labelledby="titulo-privacidad">
        <div className="contenedor">
          <p className="etiqueta">{t.privacidad.etiqueta}</p>
          <h2 id="titulo-privacidad" className="seccion-titulo">
            {t.privacidad.titulo}
          </h2>
          <ul className="grilla-tres">
            {t.privacidad.puntos.map((p) => (
              <li key={p.titulo} className="tarjeta-sitio">
                <span className="paso-icono">
                  <IconoEscudo />
                </span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Comercios */}
      <section className="seccion" aria-labelledby="titulo-comercios">
        <div className="contenedor">
          <div className="banda-lima">
            <div>
              <p className="etiqueta">{t.comerciosTeaser.etiqueta}</p>
              <h2 id="titulo-comercios" className="seccion-titulo">
                {t.comerciosTeaser.titulo}
              </h2>
              <p className="seccion-texto">{t.comerciosTeaser.texto}</p>
            </div>
            <Link href="/comercios" className="btn btn-noche btn-grande">
              {t.comerciosTeaser.cta}
              <IconoFlecha />
            </Link>
          </div>
        </div>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="seccion seccion-suave" aria-labelledby="titulo-preguntas">
        <div className="contenedor angosto-sitio">
          <p className="etiqueta">{t.preguntas.etiqueta}</p>
          <h2 id="titulo-preguntas" className="seccion-titulo">
            {t.preguntas.titulo}
          </h2>
          <div className="preguntas">
            {t.preguntas.lista.map((q) => (
              <details key={q.p}>
                <summary>{q.p}</summary>
                <p>{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Descarga */}
      <section id="descargar" className="seccion" aria-labelledby="titulo-descargar">
        <div className="contenedor">
          <div className="cta-final">
            <h2 id="titulo-descargar">{t.ctaFinal.titulo}</h2>
            <p>{t.ctaFinal.texto}</p>
            <Tiendas oscuro />
          </div>
        </div>
      </section>
    </main>
  );
}
