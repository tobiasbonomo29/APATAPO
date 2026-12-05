import { textos } from '@apatapo/shared';
import Link from 'next/link';
import { fecha, leer, valor, type Params } from '../../../lib/datos';
import { actualizarComercio, cambiarEstadoPerfil, revisarAlerta } from '../acciones';
import { Aviso } from '../Aviso';

const t = textos.web.admin;
const a = t.alertas;

type Alerta = {
  id: string;
  tipo: string;
  detalle: Record<string, unknown>;
  estado: 'abierta' | 'revisada';
  creado_en: string;
  perfil_id: string | null;
  perfil_nombre: string | null;
  perfil_estado: string | null;
  comercio_id: string | null;
  comercio_nombre: string | null;
  comercio_estado: string | null;
};

const detalle = (d: Record<string, unknown>) =>
  Object.entries(d)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' · ');

export default async function AdminAlertas({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const estado = valor(sp, 'estado') === 'revisada' ? 'revisada' : 'abierta';
  const lista = await leer<Alerta[]>('admin_alertas', { p_estado: estado });
  const volver = `/admin/alertas?estado=${estado}`;

  return (
    <>
      <h1>{t.menu.alertas}</h1>
      <Aviso sp={sp} />
      <nav className="pestanas">
        <Link
          href="/admin/alertas?estado=abierta"
          aria-current={estado === 'abierta' ? 'page' : undefined}
        >
          {a.abiertas}
        </Link>
        <Link
          href="/admin/alertas?estado=revisada"
          aria-current={estado === 'revisada' ? 'page' : undefined}
        >
          {a.revisadas}
        </Link>
      </nav>
      {lista.length === 0 ? (
        <p>{t.sinResultados}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{a.fecha}</th>
              <th>{a.tipo}</th>
              <th>{a.sujeto}</th>
              <th>{a.detalle}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map((x) => (
              <tr key={x.id}>
                <td>{fecha(x.creado_en)}</td>
                <td>{a.tipos[x.tipo] ?? x.tipo}</td>
                <td>
                  {x.perfil_id ? (
                    <Link href={`/admin/usuarios?q=${x.perfil_id}`}>
                      {x.perfil_nombre ?? x.perfil_id} ({x.perfil_estado})
                    </Link>
                  ) : (
                    `${x.comercio_nombre ?? ''} (${x.comercio_estado ?? ''})`
                  )}
                </td>
                <td>
                  <small>{detalle(x.detalle)}</small>
                </td>
                <td className="acciones">
                  {x.estado === 'abierta' ? (
                    <form action={revisarAlerta}>
                      <input type="hidden" name="id" value={x.id} />
                      <input type="hidden" name="volver" value={volver} />
                      <button type="submit" className="secundario">
                        {a.marcarRevisada}
                      </button>
                    </form>
                  ) : null}
                  {x.perfil_id && x.perfil_estado !== 'bloqueado' ? (
                    <form action={cambiarEstadoPerfil}>
                      <input type="hidden" name="id" value={x.perfil_id} />
                      <input type="hidden" name="estado" value="bloqueado" />
                      <input type="hidden" name="volver" value={volver} />
                      <button type="submit" className="peligro">
                        {a.bloquear}
                      </button>
                    </form>
                  ) : null}
                  {x.comercio_id && x.comercio_estado === 'aprobado' ? (
                    <form action={actualizarComercio}>
                      <input type="hidden" name="id" value={x.comercio_id} />
                      <input type="hidden" name="estado" value="pausado" />
                      <input type="hidden" name="volver" value={volver} />
                      <button type="submit" className="peligro">
                        {a.pausarComercio}
                      </button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
