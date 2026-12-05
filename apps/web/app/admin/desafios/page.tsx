import { textos } from '@apatapo/shared';
import { leer, numero, type Params } from '../../../lib/datos';
import { activarDesafio, cerrarDesafio, crearDesafio } from '../acciones';
import { Aviso } from '../Aviso';
import { BotonConfirmar } from '../BotonConfirmar';

const t = textos.web.admin;
const d = t.desafios;

type Desafio = {
  id: string;
  marca: string;
  titulo: string;
  premio: string;
  meta_pasos: number;
  aporte_minimo: number;
  inicio: string;
  fin: string;
  requiere_meta: boolean;
  estado: keyof typeof d.estados;
  participantes: number;
  ganadores: number;
};

const VOLVER = '/admin/desafios';

export default async function AdminDesafios({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const lista = await leer<Desafio[]>('admin_desafios');

  return (
    <>
      <h1>{t.menu.desafios}</h1>
      <Aviso sp={sp} />
      <table>
        <thead>
          <tr>
            <th>{d.titulo}</th>
            <th>{d.premio}</th>
            <th>
              {d.inicio} – {d.fin}
            </th>
            <th>{d.meta}</th>
            <th>
              {d.participantes} / {d.ganadores}
            </th>
            <th />
          </tr>
        </thead>
        <tbody>
          {lista.map((x) => (
            <tr key={x.id}>
              <td>
                <strong>{x.titulo}</strong>
                <br />
                <small>
                  {x.marca} · {d.estados[x.estado]}
                </small>
              </td>
              <td>{x.premio}</td>
              <td>
                {x.inicio} – {x.fin}
              </td>
              <td>
                {numero(x.meta_pasos)}
                <br />
                <small>
                  {d.aporteMinimo}: {numero(x.aporte_minimo)}
                </small>
              </td>
              <td>
                {numero(x.participantes)} / {numero(x.ganadores)}
              </td>
              <td>
                {x.estado === 'borrador' ? (
                  <form action={activarDesafio}>
                    <input type="hidden" name="id" value={x.id} />
                    <input type="hidden" name="volver" value={VOLVER} />
                    <button type="submit">{d.activar}</button>
                  </form>
                ) : x.estado === 'activo' ? (
                  <form action={cerrarDesafio}>
                    <input type="hidden" name="id" value={x.id} />
                    <input type="hidden" name="volver" value={VOLVER} />
                    <BotonConfirmar texto={d.cerrar} confirmacion={d.confirmarCerrar} />
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>{d.nuevo}</h2>
      <form action={crearDesafio} className="formulario">
        <input type="hidden" name="volver" value={VOLVER} />
        <label>
          {d.marca}
          <input name="marca" required maxLength={80} />
        </label>
        <label>
          {d.titulo}
          <input name="titulo" required minLength={2} maxLength={80} />
        </label>
        <label>
          {d.descripcion}
          <textarea name="descripcion" rows={3} />
        </label>
        <label>
          {d.meta}
          <input name="meta" type="number" min={1} step={1} required />
        </label>
        <label>
          {d.aporteMinimo}
          <input name="aporte" type="number" min={1} step={1} required />
        </label>
        <label>
          {d.inicio}
          <input name="inicio" type="date" required />
        </label>
        <label>
          {d.fin}
          <input name="fin" type="date" required />
        </label>
        <label>
          {d.premio}
          <input name="premio" required />
        </label>
        <label className="casilla">
          <input name="requiere_meta" type="checkbox" defaultChecked />
          {d.requiereMeta}
        </label>
        <button type="submit">{d.crear}</button>
      </form>
    </>
  );
}
