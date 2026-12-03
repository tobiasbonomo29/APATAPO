import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { supabase } from '../lib/supabase';
import { sincronizarPasos } from './sincronizar';
import type { ResumenInicio } from './tipos';

/**
 * Datos de Inicio. Sincroniza al abrir la pantalla, al volver a la app y con
 * pull-to-refresh; después pide el resumen al servidor (fuente de verdad del saldo).
 */
export function useInicio() {
  const [resumen, setResumen] = useState<ResumenInicio | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [errorSync, setErrorSync] = useState(false);
  const [ultimaSync, setUltimaSync] = useState<Date | null>(null);
  const enCurso = useRef(false);

  const cargarResumen = useCallback(async () => {
    const { data, error } = await supabase.rpc('resumen_inicio');
    if (!error) setResumen(data as ResumenInicio);
  }, []);

  const actualizar = useCallback(async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    setSincronizando(true);
    try {
      await sincronizarPasos();
      setErrorSync(false);
      setUltimaSync(new Date());
    } catch (e) {
      console.warn('sync', e);
      setErrorSync(true);
    } finally {
      // Aunque falle la lectura de pasos, se muestra lo que ya tiene el servidor.
      await cargarResumen();
      setSincronizando(false);
      enCurso.current = false;
    }
  }, [cargarResumen]);

  useFocusEffect(
    useCallback(() => {
      void actualizar();
    }, [actualizar]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (e) => {
      if (e === 'active') void actualizar();
    });
    return () => sub.remove();
  }, [actualizar]);

  return { resumen, sincronizando, errorSync, ultimaSync, actualizar };
}
