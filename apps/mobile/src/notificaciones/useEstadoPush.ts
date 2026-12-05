import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { activarPush, estadoPush, type EstadoPush } from './push';

export function useEstadoPush() {
  const [estado, setEstado] = useState<EstadoPush | null>(null);

  useFocusEffect(
    useCallback(() => {
      void estadoPush().then(setEstado);
    }, []),
  );

  const activar = useCallback(async () => {
    setEstado(await activarPush(true));
  }, []);

  return { estado, activar };
}
