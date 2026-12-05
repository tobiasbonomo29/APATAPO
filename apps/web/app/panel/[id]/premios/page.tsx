import { textos } from '@apatapo/shared';
import type { Params } from '../../../../lib/datos';
import { Aviso } from '../../../admin/Aviso';
import { guardarPremio } from '../acciones';
import { panelComercio, type Premio } from '../datos';

const p = textos.web.panel.premios;

function CamposPremio({ premio, comercioId }: { premio?: Premio; comercioId: string }) {
  return (
    <>
      <input type="hidden" name="comercio_id" value={comercioId} />
      <input type="hidden" name="seccion" value="premios" />
      {premio ? <input type="hidden" name="premio_id" value={premio.id} /> : null}
      <label>
        {p.titulo}
        <input name="titulo" defaultValue={premio?.titulo} required minLength={2} maxLength={80} />
      </label>
      <label>
        {p.descripcion}
        <input name="descripcion" defaultValue={premio?.descripcion} maxLength={200} />
      </label>
      <label>
        {p.precio}
        <input
          name="precio"
          type="number"
          min={1}
          step={1}
          defaultValue={premio?.precio_patas}
          required
          className="corto"
        />
      </label>
      <label>
        {p.cupo}
        <input
          name="cupo"
          type="number"
          min={0}
          step={1}
          defaultValue={premio?.cupo_diario}
          required
          className="corto"
        />
      </label>
      <label className="casilla">
        <input name="activo" type="checkbox" defaultChecked={premio?.activo ?? true} />
        {p.activo}
      </label>
    </>
  );
}

export default async function Premios({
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
      <h1>{textos.web.panel.menu.premios}</h1>
      <Aviso sp={sp} />
      <p>
        <small>{p.ayudaCupo}</small>
      </p>
      {c.premios.length === 0 ? <p>{p.sinPremios}</p> : null}
      {c.premios.map((premio) => (
        <form key={premio.id} action={guardarPremio} className="tarjeta-form">
          <p>
            <strong>{premio.activo ? p.activo : p.pausado}</strong> ·{' '}
            {p.cupoHoy(premio.cupo_usado_hoy, premio.cupo_diario)}
          </p>
          <div className="en-linea">
            <CamposPremio premio={premio} comercioId={id} />
            <button type="submit">{p.guardar}</button>
          </div>
        </form>
      ))}
      <h2>{p.nuevo}</h2>
      <form action={guardarPremio} className="formulario">
        <CamposPremio comercioId={id} />
        <button type="submit">{p.crear}</button>
      </form>
    </>
  );
}
