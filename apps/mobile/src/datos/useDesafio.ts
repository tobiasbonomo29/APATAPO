import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { DesafioActivo, UltimoDesafio } from './tipos';

export function useDesafio() {
  const [desafio, setDesafio] = useState<DesafioActivo | null | undefined>(undefined);
  const [ultimo, setUltimo] = useState<UltimoDesafio | null>(null);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    const [activo, anterior] = await Promise.all([
      supabase.rpc('desafio_activo'),
      supabase.rpc('mi_ultimo_desafio'),
    ]);
    setDesafio(activo.error ? null : ((activo.data as DesafioActivo | null) ?? null));
    setUltimo((anterior.data as UltimoDesafio | null) ?? null);
    setCargando(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  return { desafio, ultimo, cargando, cargar };
}
