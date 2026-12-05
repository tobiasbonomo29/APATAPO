import { textos } from '@apatapo/shared';
import { leer, numero } from '../../../../lib/datos';

const m = textos.web.panel.metricas;

type Metricas = {
  canjes_hoy: number;
  canjes_7_dias: number;
  canjes_30_dias: number;
  personas_30_dias: number;
  patas_30_dias: number;
  por_dia: { dia: string; canjes: number }[];
  por_premio: { premio: string; canjes: number }[];
};

const diaCorto = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric' });

export default async function Metricas({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await leer<Metricas>('metricas_comercio', { p_comercio_id: id });
  const max = Math.max(1, ...d.por_dia.map((x) => x.canjes));

  return (
    <>
      <h1>{textos.web.panel.menu.metricas}</h1>
      <div className="tarjetas">
        {(
          [
            [m.canjesHoy, d.canjes_hoy],
            [m.canjes7, d.canjes_7_dias],
            [m.canjes30, d.canjes_30_dias],
            [m.personas30, d.personas_30_dias],
            [m.patas30, d.patas_30_dias],
          ] as const
        ).map(([etiqueta, valor]) => (
          <div key={etiqueta} className="tarjeta">
            <span>{etiqueta}</span>
            <strong>{numero(valor)}</strong>
          </div>
        ))}
      </div>

      <h2>{m.porDia}</h2>
      <table className="barras">
        <tbody>
          {d.por_dia.map((x) => (
            <tr key={x.dia}>
              <th scope="row">{diaCorto(x.dia)}</th>
              <td>
                <span className="barra-dato" style={{ width: `${(x.canjes / max) * 100}%` }} />
                <span className="barra-valor">{x.canjes}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>{m.porPremio}</h2>
      {d.por_premio.length === 0 ? (
        <p>{textos.web.admin.sinResultados}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{m.premio}</th>
              <th>{m.canjes}</th>
            </tr>
          </thead>
          <tbody>
            {d.por_premio.map((x) => (
              <tr key={x.premio}>
                <td>{x.premio}</td>
                <td>{numero(x.canjes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
