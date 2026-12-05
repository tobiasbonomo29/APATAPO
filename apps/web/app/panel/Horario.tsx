import { textos } from '@apatapo/shared';
import { DIAS, type Horario } from '../../lib/horario';

const l = textos.web.panel.local;

/** Campos de horario: un tramo por día. */
export function CamposHorario({ horario }: { horario?: Horario }) {
  return (
    <fieldset className="horario">
      <legend>{l.horario}</legend>
      <p>
        <small>{l.ayudaHorario}</small>
      </p>
      {DIAS.map((d) => {
        const tramo = horario?.[d]?.[0];
        const cerrado = horario ? !tramo : d === 'dom';
        return (
          <div key={d} className="en-linea">
            <span className="dia">{l.dias[d]}</span>
            <label className="casilla">
              <input type="checkbox" name={`cerrado_${d}`} defaultChecked={cerrado} />
              {l.cerradoDia}
            </label>
            <label>
              <span className="sr-only">
                {l.abre} {l.dias[d]}
              </span>
              <input type="time" name={`abre_${d}`} defaultValue={tramo?.abre ?? '09:00'} />
            </label>
            <span aria-hidden="true">–</span>
            <label>
              <span className="sr-only">
                {l.cierra} {l.dias[d]}
              </span>
              <input
                type="time"
                name={`cierra_${d}`}
                defaultValue={tramo?.cierra === '24:00' ? '00:00' : (tramo?.cierra ?? '19:00')}
              />
            </label>
          </div>
        );
      })}
    </fieldset>
  );
}
