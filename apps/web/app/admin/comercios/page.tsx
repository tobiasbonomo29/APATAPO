import { textos } from '@apatapo/shared';
import { leer, numero, valor, type Params } from '../../../lib/datos';
import { actualizarComercio } from '../acciones';
import { Aviso } from '../Aviso';

const t = textos.web.admin;
const c = t.comercios;

type Comercio = {
  id: string;
  nombre: string;
  rut: string;
  direccion: string;
  comuna: string;
  categoria: keyof typeof c.categorias;
  estado: keyof typeof c.estados;
  canjes_validados: number;
  correo_dueno: string | null;
};

export default async function AdminComercios({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const q = valor(sp, 'q');
  const estado = valor(sp, 'estado');
  const lista = await leer<Comercio[]>('admin_comercios', {
    p_busqueda: q,
    p_estado: estado && estado in c.estados ? estado : null,
  });
  const volver = `/admin/comercios?${new URLSearchParams({ q: q ?? '', estado: estado ?? '' })}`;

  return (
    <>
      <h1>{t.menu.comercios}</h1>
      <Aviso sp={sp} />
      <form className="filtros" role="search">
        <input name="q" defaultValue={q ?? ''} placeholder={c.busqueda} aria-label={c.busqueda} />
        <select name="estado" defaultValue={estado ?? ''} aria-label={c.estado}>
          <option value="">{t.todos}</option>
          {Object.entries(c.estados).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button type="submit">{t.buscar}</button>
      </form>
      {lista.length === 0 ? (
        <p>{t.sinResultados}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{c.nombre}</th>
              <th>{c.comuna}</th>
              <th>{c.dueno}</th>
              <th>{c.canjes}</th>
              <th>
                {c.estado} / {c.categoria}
              </th>
            </tr>
          </thead>
          <tbody>
            {lista.map((x) => (
              <tr key={x.id}>
                <td>
                  <strong>{x.nombre}</strong>
                  <br />
                  <small>
                    {x.rut} · {x.direccion}
                  </small>
                </td>
                <td>{x.comuna}</td>
                <td>{x.correo_dueno ?? '—'}</td>
                <td>{numero(x.canjes_validados)}</td>
                <td>
                  <form action={actualizarComercio} className="en-linea">
                    <input type="hidden" name="id" value={x.id} />
                    <input type="hidden" name="volver" value={volver} />
                    <select
                      name="estado"
                      defaultValue={x.estado}
                      aria-label={`${c.estado} ${x.nombre}`}
                    >
                      {Object.entries(c.estados).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <select
                      name="categoria"
                      defaultValue={x.categoria}
                      aria-label={`${c.categoria} ${x.nombre}`}
                    >
                      {Object.entries(c.categorias).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                    <button type="submit">{t.guardar}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
