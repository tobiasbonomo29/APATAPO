import { textos } from '@apatapo/shared';
import { Pantalla } from '../../src/ui/Pantalla';
import { Texto } from '../../src/ui/Texto';

// Hito 3: desafío activo, progreso colectivo y ranking de comunas.
export default function Desafios() {
  return (
    <Pantalla centrado>
      <Texto variante="titulo">{textos.desafios.tab}</Texto>
      <Texto variante="secundario">{textos.desafios.vacio}</Texto>
    </Pantalla>
  );
}
