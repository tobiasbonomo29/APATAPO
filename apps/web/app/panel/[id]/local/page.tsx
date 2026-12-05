import { textos } from '@apatapo/shared';
import type { Params } from '../../../../lib/datos';
import { Aviso } from '../../../admin/Aviso';
import { CamposHorario } from '../../Horario';
import { guardarHorario } from '../acciones';
import { panelComercio } from '../datos';

const l = textos.web.panel.local;
const categorias = textos.web.admin.comercios.categorias as Record<string, string>;

export default async function Local({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Params;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const c = await panelComercio(id);

  return (
    <>
      <h1>{textos.web.panel.menu.local}</h1>
      <Aviso sp={sp} />
      <h2>{l.datos}</h2>
      <dl className="datos">
        <dt>{textos.web.panel.registro.nombre}</dt>
        <dd>{c.nombre}</dd>
        <dt>{textos.web.panel.registro.rut}</dt>
        <dd>{c.rut}</dd>
        <dt>{textos.web.panel.registro.direccion}</dt>
        <dd>
          {c.direccion}, {c.comuna}
        </dd>
        <dt>{textos.web.panel.registro.categoria}</dt>
        <dd>{categorias[c.categoria] ?? c.categoria}</dd>
      </dl>
      <p>
        <small>{l.cambiarDatos}</small>
      </p>
      <p>
        <strong>{c.abierto ? l.abierto : l.cerrado}</strong>
      </p>
      <form action={guardarHorario} className="formulario">
        <input type="hidden" name="comercio_id" value={id} />
        <input type="hidden" name="seccion" value="local" />
        <CamposHorario horario={c.horario} />
        <button type="submit">{l.guardarHorario}</button>
      </form>
    </>
  );
}
