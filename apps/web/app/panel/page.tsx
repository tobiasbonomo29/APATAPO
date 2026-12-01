import { textos } from '@apatapo/shared';

/** Panel de comercios (dueño y cajero). El acceso por rol se agrega con la autenticación. */
export default function Panel() {
  return (
    <main>
      <h1>{textos.web.panel.titulo}</h1>
      <p>{textos.web.enConstruccion}</p>
    </main>
  );
}
