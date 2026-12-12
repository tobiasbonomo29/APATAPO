import type { DocumentoLegal as Documento } from '@apatapo/shared';

/** Página de texto legal o de ayuda del sitio público. */
export function DocumentoLegal({ documento }: { documento: Documento }) {
  return (
    <main className="sitio-main">
      <article className="contenedor legal">
        <header className="legal-cabecera">
          <h1>{documento.titulo}</h1>
          <p className="legal-bajada">{documento.bajada}</p>
          <p className="legal-fecha">Actualizado el {documento.actualizado}</p>
        </header>
        {documento.bloques.map((bloque) => (
          <section key={bloque.titulo} className="legal-bloque">
            <h2>{bloque.titulo}</h2>
            {bloque.lista ? (
              <ul>
                {bloque.lista.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
            {bloque.parrafos?.map((parrafo) => (
              <p key={parrafo}>{parrafo}</p>
            ))}
          </section>
        ))}
      </article>
    </main>
  );
}
