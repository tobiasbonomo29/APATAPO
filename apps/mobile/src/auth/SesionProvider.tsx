import type { Session } from '@supabase/supabase-js';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Perfil } from '../datos/tipos';
import { identificar } from '../lib/observabilidad';
import { supabase } from '../lib/supabase';
import { activarPush, desactivarPush } from '../notificaciones/push';
import { registrarDispositivo } from './dispositivo';

type Sesion = {
  cargando: boolean;
  sesion: Session | null;
  perfil: Perfil | null;
  recargarPerfil: () => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

const Contexto = createContext<Sesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  const cargarPerfil = useCallback(async (s: Session | null) => {
    if (!s) {
      setPerfil(null);
      return;
    }
    const { data, error } = await supabase
      .from('perfiles')
      .select('id, nombre, comuna, celular, celular_verificado, fecha_nacimiento, estado')
      .eq('id', s.user.id)
      .single();
    if (error) console.warn('perfil', error.message);
    setPerfil((data as Perfil | null) ?? null);
  }, []);

  useEffect(() => {
    let activo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!activo) return;
      setSesion(data.session);
      await cargarPerfil(data.session);
      setCargando(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((evento, nueva) => {
      setSesion(nueva);
      identificar(nueva?.user.id ?? null);
      if (evento === 'SIGNED_IN' || evento === 'USER_UPDATED' || evento === 'SIGNED_OUT') {
        void cargarPerfil(nueva);
      }
      if (evento === 'SIGNED_IN') {
        void registrarDispositivo();
        // Solo registra el token si el permiso ya está dado; no muestra el diálogo.
        void activarPush(false);
      }
    });

    return () => {
      activo = false;
      sub.subscription.unsubscribe();
    };
  }, [cargarPerfil]);

  const valor = useMemo<Sesion>(
    () => ({
      cargando,
      sesion,
      perfil,
      recargarPerfil: () => cargarPerfil(sesion),
      cerrarSesion: async () => {
        await desactivarPush().catch(() => undefined);
        await supabase.auth.signOut();
      },
    }),
    [cargando, sesion, perfil, cargarPerfil],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSesion(): Sesion {
  const v = useContext(Contexto);
  if (!v) throw new Error('useSesion fuera de SesionProvider');
  return v;
}
