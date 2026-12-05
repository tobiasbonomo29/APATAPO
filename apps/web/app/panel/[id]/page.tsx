import { textos } from '@apatapo/shared';
import { Validar } from './Validar';

const v = textos.web.panel.validar;

export default async function ValidarPagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <section className="angosto">
      <h1>{v.titulo}</h1>
      <p>{v.ayuda}</p>
      <Validar comercioId={id} />
    </section>
  );
}
