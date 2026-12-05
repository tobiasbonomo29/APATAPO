import { textos } from '@apatapo/shared';
import { leer, type Params } from '../../../../lib/datos';
import { Aviso } from '../../../admin/Aviso';
import { invitarCajero, quitarCajero } from '../acciones';

const e = textos.web.panel.equipo;
const roles = textos.web.panel.roles;

type Miembro = { user_id: string; correo: string; rol: string };

export default async function Equipo({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Params;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const equipo = await leer<Miembro[]>('equipo_comercio', { p_comercio_id: id });

  return (
    <>
      <h1>{e.titulo}</h1>
      <Aviso sp={sp} />
      <table>
        <thead>
          <tr>
            <th>{e.correo}</th>
            <th>{e.rol}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {equipo.map((m) => (
            <tr key={m.user_id}>
              <td>{m.correo}</td>
              <td>{roles[m.rol]}</td>
              <td>
                {m.rol === 'cajero' ? (
                  <form action={quitarCajero}>
                    <input type="hidden" name="comercio_id" value={id} />
                    <input type="hidden" name="seccion" value="equipo" />
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <button type="submit" className="secundario">
                      {e.quitar}
                    </button>
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>{e.invitar}</h2>
      <p>{e.invitarAyuda}</p>
      <form action={invitarCajero} className="en-linea">
        <input type="hidden" name="comercio_id" value={id} />
        <input type="hidden" name="seccion" value="equipo" />
        <input name="correo" type="email" required aria-label={e.correo} placeholder={e.correo} />
        <button type="submit">{e.invitar}</button>
      </form>
    </>
  );
}
