import { textos } from '@apatapo/shared';

const t = textos.web.sitio.tiendas;

/** Insignias de tiendas. La app aún no está publicada: se muestran como "muy pronto", sin enlace. */
export function Tiendas({ oscuro = false }: { oscuro?: boolean }) {
  return (
    <ul className={`tiendas${oscuro ? ' tiendas-oscuro' : ''}`}>
      {[t.appStore, t.googlePlay].map((tienda) => (
        <li key={tienda} className="tienda">
          <small>{t.proximamente}</small>
          <strong>{tienda}</strong>
        </li>
      ))}
    </ul>
  );
}
