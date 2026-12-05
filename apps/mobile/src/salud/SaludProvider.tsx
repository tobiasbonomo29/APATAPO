import { registrarEvento } from '../lib/observabilidad';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import { proveedorSalud } from '.';
import type { Disponibilidad, EstadoPermiso } from './tipos';

type Salud = {
  cargando: boolean;
  disponibilidad: Disponibilidad;
  permiso: EstadoPermiso;
  /** true si ya se puede leer (o, en iOS, si ya se preguntó). */
  listo: boolean;
  solicitar: () => Promise<void>;
  refrescar: () => Promise<void>;
};

const Contexto = createContext<Salud | null>(null);

export function SaludProvider({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true);
  const [disponibilidad, setDisponibilidad] = useState<Disponibilidad>('no_disponible');
  const [permiso, setPermiso] = useState<EstadoPermiso>('sin_preguntar');

  const refrescar = useCallback(async () => {
    try {
      const d = await proveedorSalud.disponibilidad();
      setDisponibilidad(d);
      setPermiso(d === 'disponible' ? await proveedorSalud.estadoPermiso() : 'denegado');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void refrescar();
    // Al volver de Configuración o de Health Connect, se revisa de nuevo.
    const sub = AppState.addEventListener('change', (e) => {
      if (e === 'active') void refrescar();
    });
    return () => sub.remove();
  }, [refrescar]);

  const valor = useMemo<Salud>(
    () => ({
      cargando,
      disponibilidad,
      permiso,
      listo:
        disponibilidad === 'disponible' && (permiso === 'concedido' || permiso === 'desconocido'),
      solicitar: async () => {
        const r = await proveedorSalud.solicitarPermiso();
        registrarEvento('permiso_salud', { resultado: r });
        setPermiso(r);
      },
      refrescar,
    }),
    [cargando, disponibilidad, permiso, refrescar],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSalud(): Salud {
  const v = useContext(Contexto);
  if (!v) throw new Error('useSalud fuera de SaludProvider');
  return v;
}
