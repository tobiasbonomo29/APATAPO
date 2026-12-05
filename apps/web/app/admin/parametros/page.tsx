import { textos } from '@apatapo/shared';
import { fecha, leer, type Params } from '../../../lib/datos';
import { actualizarParametro } from '../acciones';
import { Aviso } from '../Aviso';

const t = textos.web.admin;
const p = t.parametros;

type Parametro = {
  clave: string;
  valor: number | boolean | string;
  descripcion: string;
  actualizado_en: string;
};

const VOLVER = '/admin/parametros';

export default async function AdminParametros({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const lista = await leer<Parametro[]>('admin_parametros');

  return (
    <>
      <h1>{t.menu.parametros}</h1>
      <p>{p.aviso}</p>
      <Aviso sp={sp} />
      <table>
        <thead>
          <tr>
            <th>{p.clave}</th>
            <th>{p.valor}</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((x) => (
            <tr key={x.clave}>
              <td>
                <code>{x.clave}</code>
                <br />
                <small>
                  {x.descripcion} · {fecha(x.actualizado_en)}
                </small>
              </td>
              <td>
                <form action={actualizarParametro} className="en-linea">
                  <input type="hidden" name="clave" value={x.clave} />
                  <input type="hidden" name="tipo" value={typeof x.valor} />
                  <input type="hidden" name="volver" value={VOLVER} />
                  {typeof x.valor === 'boolean' ? (
                    <select name="valor" defaultValue={String(x.valor)} aria-label={x.clave}>
                      <option value="true">{p.si}</option>
                      <option value="false">{p.no}</option>
                    </select>
                  ) : (
                    <input
                      name="valor"
                      type={typeof x.valor === 'number' ? 'number' : 'text'}
                      min={0}
                      step={1}
                      defaultValue={String(x.valor)}
                      required
                      className="corto"
                      aria-label={x.clave}
                    />
                  )}
                  <button type="submit">{t.guardar}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
