import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Respuesta háptica en momentos clave. Nunca debe romper un flujo: los errores se ignoran.
const activa = Platform.OS === 'ios' || Platform.OS === 'android';

export const haptica = {
  /** Algo salió bien (canje validado, código verificado). */
  exito: () => {
    if (activa)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  /** Acción importante confirmada (código generado). */
  firme: () => {
    if (activa) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  /** Selección (filtros, pestañas de contenido). */
  seleccion: () => {
    if (activa) void Haptics.selectionAsync().catch(() => {});
  },
  error: () => {
    if (activa)
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  },
};
