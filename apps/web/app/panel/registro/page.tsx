import { textos } from '@apatapo/shared';
import { FormularioRegistro } from './Formulario';

const r = textos.web.panel.registro;

export default function Registro() {
  return (
    <main className="angosto">
      <h1>{r.titulo}</h1>
      <p>{r.ayuda}</p>
      <FormularioRegistro />
    </main>
  );
}
