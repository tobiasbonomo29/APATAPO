import { textos } from '@apatapo/shared';
import { fecha, leer, valor, type Params } from '../../../lib/admin';

const t = textos.web.admin;
const k = t.canjes;

type Canje = {
  id: string;
  codigo: string;
  estado: keyof typeof k.estados;
  precio_patas: number;
  creado_en: string;
  validado_en: string | null;
  premio: string;
  comercio: string;
  persona: string | null;
};

export default async function AdminCanjes({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const q = valor(sp, 'q');
  const lista = await leer<Canje[]>('admin_canjes', { p_busqueda: q });

  return (
    <>
      <h1>{t.menu.canjes}</h1>
      <form className="filtros" role="search">
        <input name="q" defaultValue={q ?? ''} placeholder={k.busqueda} aria-label={k.busqueda} />
        <button type="submit">{t.buscar}</button>
      </form>
      {lista.length === 0 ? (
        <p>{t.sinResultados}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{k.fecha}</th>
              <th>{k.comercio}</th>
              <th>{k.premio}</th>
              <th>{k.persona}</th>
              <th>{k.patas}</th>
              <th>{k.codigo}</th>
              <th>{k.estado}</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((x) => (
              <tr key={x.id}>
                <td>{fecha(x.validado_en ?? x.creado_en)}</td>
                <td>{x.comercio}</td>
                <td>{x.premio}</td>
                <td>{x.persona ?? '—'}</td>
                <td>{x.precio_patas}</td>
                <td>{x.codigo}</td>
                <td>{k.estados[x.estado]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
