import { FOTO_COMERCIO, textos, urlFotoComercio } from '@apatapo/shared';
import type { Params } from '../../../../lib/datos';
import { entorno } from '../../../../lib/entorno';
import { Aviso } from '../../../admin/Aviso';
import { CamposHorario } from '../../Horario';
import { guardarHorario, quitarFoto, subirFoto } from '../acciones';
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

      <h2>{l.foto}</h2>
      <p>
        <small>{l.fotoAyuda}</small>
      </p>
      {c.fotos[0] ? (
        <>
          <img
            src={urlFotoComercio(entorno.supabaseUrl, c.fotos[0])}
            alt={l.fotoActual}
            className="foto-local"
          />
          <form action={quitarFoto}>
            <input type="hidden" name="comercio_id" value={id} />
            <input type="hidden" name="seccion" value="local" />
            <button type="submit" className="secundario">
              {l.quitarFoto}
            </button>
          </form>
        </>
      ) : (
        <p>{l.sinFoto}</p>
      )}
      <form action={subirFoto} className="formulario">
        <input type="hidden" name="comercio_id" value={id} />
        <input type="hidden" name="seccion" value="local" />
        <label>
          {l.elegirFoto}
          <input
            name="foto"
            type="file"
            accept={Object.keys(FOTO_COMERCIO.extensiones).join(',')}
            required
          />
        </label>
        <button type="submit">{l.subirFoto}</button>
      </form>
    </>
  );
}
