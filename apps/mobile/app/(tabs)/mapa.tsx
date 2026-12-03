import { textos } from '@apatapo/shared';
import { Pantalla } from '../../src/ui/Pantalla';
import { Texto } from '../../src/ui/Texto';

// Hito 2: mapa con comercios (react-native-maps + búsqueda por cercanía con PostGIS).
export default function Mapa() {
  return (
    <Pantalla centrado>
      <Texto variante="titulo">{textos.mapa.tab}</Texto>
      <Texto variante="secundario">{textos.mapa.proximamente}</Texto>
    </Pantalla>
  );
}
