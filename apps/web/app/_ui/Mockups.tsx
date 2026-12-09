import { textos } from '@apatapo/shared';
import { Isotipo } from './Logo';

const m = textos.web.sitio.mockup;
const mp = textos.web.sitio.comercios.mockup;

/** Teléfono con la pantalla de Inicio de la app. Ilustración con datos de ejemplo. */
export function TelefonoApp() {
  const radio = 64;
  const circ = 2 * Math.PI * radio;
  return (
    <div className="telefono" role="img" aria-label={m.etiqueta}>
      <div className="telefono-pantalla" aria-hidden="true">
        <div className="tel-encabezado">
          <span>{m.saludo}</span>
          <span className="tel-saldo">{m.saldo}</span>
        </div>
        <div className="tel-hero">
          <svg width="160" height="160" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={radio}
              stroke="rgba(250,247,240,.14)"
              strokeWidth="14"
              fill="none"
            />
            <circle
              cx="80"
              cy="80"
              r={radio}
              stroke="var(--color-primario)"
              strokeWidth="14"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - 0.82)}
              transform="rotate(-90 80 80)"
            />
          </svg>
          <div className="tel-cifra">
            <strong>{m.pasos}</strong>
            <span>{m.pasosHoy}</span>
            <small>{m.meta}</small>
          </div>
          <span className="tel-patas">{m.patasHoy}</span>
        </div>
        <div className="tel-premio">
          <div>
            <strong>{m.premio}</strong>
            <small>{m.local}</small>
          </div>
          <span className="tel-precio">{m.precio}</span>
        </div>
        <div className="tel-boton">{m.canjear}</div>
      </div>
    </div>
  );
}

/** Vista del panel de comercios validando un código. Ilustración con datos de ejemplo. */
export function PanelComercioMock() {
  return (
    <div className="panel-mock" role="img" aria-label={mp.etiqueta}>
      <div aria-hidden="true">
        <div className="panel-mock-barra">
          <Isotipo tamano={22} />
          <span />
          <span />
          <span />
        </div>
        <div className="panel-mock-cuerpo">
          <strong>{mp.titulo}</strong>
          <div className="panel-mock-codigo">{mp.codigo}</div>
          <div className="panel-mock-ok">{mp.resultado}</div>
          <div className="panel-mock-cifras">
            <div>
              <small>{mp.canjesHoy}</small>
              <strong>{mp.canjesHoyValor}</strong>
            </div>
            <div>
              <small>{mp.personas}</small>
              <strong>{mp.personasValor}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
