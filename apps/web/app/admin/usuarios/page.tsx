import { textos } from '@apatapo/shared';
import { fecha, leer, numero, valor, type Params } from '../../../lib/admin';
import { ajustarPatas, cambiarEstadoPerfil } from '../acciones';
import { Aviso } from '../Aviso';

const t = textos.web.admin;
const u = t.usuarios;

type Persona = {
  id: string;
  nombre: string | null;
  comuna: string | null;
  celular: string | null;
  celular_verificado: boolean;
  estado: keyof typeof u.estados;
  creado_en: string;
  saldo: number;
  cuentas_mismo_dispositivo: number;
};

export default async function AdminUsuarios({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const q = valor(sp, 'q');
  const lista = await leer<Persona[]>('admin_usuarios', { p_busqueda: q });
  const volver = `/admin/usuarios?${new URLSearchParams({ q: q ?? '' })}`;

  return (
    <>
      <h1>{t.menu.usuarios}</h1>
      <Aviso sp={sp} />
      <form className="filtros" role="search">
        <input name="q" defaultValue={q ?? ''} placeholder={u.busqueda} aria-label={u.busqueda} />
        <button type="submit">{t.buscar}</button>
      </form>
      {lista.length === 0 ? (
        <p>{t.sinResultados}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{u.nombre}</th>
              <th>{u.celular}</th>
              <th>{u.saldo}</th>
              <th>{u.estado}</th>
              <th>{u.ajustar}</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((p) => (
              <tr key={p.id}>
                <td>
                  <strong>{p.nombre ?? '—'}</strong>
                  <br />
                  <small>
                    {p.comuna ?? '—'} · {fecha(p.creado_en)}
                    {p.cuentas_mismo_dispositivo > 0
                      ? ` · ${u.mismoDispositivo}: ${p.cuentas_mismo_dispositivo + 1}`
                      : ''}
                  </small>
                </td>
                <td>
                  {p.celular ?? '—'}
                  {p.celular_verificado ? <small> ({u.verificado})</small> : null}
                </td>
                <td>{numero(p.saldo)}</td>
                <td className="acciones">
                  <span>{u.estados[p.estado]}</span>
                  {p.estado !== 'bloqueado' ? (
                    <EstadoBoton
                      id={p.id}
                      estado="bloqueado"
                      texto={u.bloquear}
                      volver={volver}
                      peligro
                    />
                  ) : (
                    <EstadoBoton id={p.id} estado="activo" texto={u.desbloquear} volver={volver} />
                  )}
                  {p.estado === 'activo' ? (
                    <EstadoBoton
                      id={p.id}
                      estado="en_revision"
                      texto={u.revision}
                      volver={volver}
                    />
                  ) : null}
                </td>
                <td>
                  <form action={ajustarPatas} className="en-linea">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="volver" value={volver} />
                    <input
                      name="cantidad"
                      type="number"
                      step={1}
                      required
                      className="corto"
                      aria-label={u.cantidad}
                      placeholder={u.cantidad}
                    />
                    <input
                      name="motivo"
                      required
                      minLength={5}
                      aria-label={u.motivo}
                      placeholder={u.motivo}
                    />
                    <button type="submit">{u.ajustar}</button>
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

function EstadoBoton(props: {
  id: string;
  estado: string;
  texto: string;
  volver: string;
  peligro?: boolean;
}) {
  return (
    <form action={cambiarEstadoPerfil}>
      <input type="hidden" name="id" value={props.id} />
      <input type="hidden" name="estado" value={props.estado} />
      <input type="hidden" name="volver" value={props.volver} />
      <button type="submit" className={props.peligro ? 'peligro' : 'secundario'}>
        {props.texto}
      </button>
    </form>
  );
}
