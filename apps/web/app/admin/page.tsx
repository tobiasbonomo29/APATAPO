import { textos } from '@apatapo/shared';

/** Backoffice de APATAPO. El acceso por rol se agrega con la autenticación. */
export default function Admin() {
  return (
    <main>
      <h1>{textos.web.admin.titulo}</h1>
      <p>{textos.web.enConstruccion}</p>
    </main>
  );
}
