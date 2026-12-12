import Constants, { ExecutionEnvironment } from 'expo-constants';

/**
 * `true` cuando la app corre dentro de Expo Go (desarrollo). Expo Go no trae los módulos
 * nativos de HealthKit, Health Connect ni Google Sign-In: con esto se reemplazan por
 * versiones simuladas. En los builds reales (dev client, preview, producción) es `false`.
 */
export const enExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
