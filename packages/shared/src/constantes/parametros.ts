/**
 * Claves de la tabla `parametros`.
 *
 * Acá solo viven las CLAVES. Los valores se guardan en la base, se editan desde el
 * backoffice y se leen en el servidor. Nunca hardcodear un valor de negocio en la app.
 */
export const CLAVES_PARAMETROS = {
  /** Pasos necesarios para 1 Pata (redondeo hacia abajo). */
  pasosPorPata: 'pasos_por_pata',
  /** Máximo de Patas que se pueden ganar por pasos en un día. */
  topeDiarioPatas: 'tope_diario_patas',
  /** Meta diaria de pasos (solo visual). */
  metaDiariaPasos: 'meta_diaria_pasos',
  /** Cuántos días hacia atrás se aceptan pasos al sincronizar (máximo 30). */
  diasAtrasPasos: 'dias_atras_pasos',
  /** Si es true, no se aceptan pasos de días anteriores a la fecha de registro. */
  limitarPasosDesdeRegistro: 'limitar_pasos_desde_registro',
  /** Pasos en un día a partir de los cuales el día queda marcado como sospechoso. */
  pasosDiaSospechoso: 'pasos_dia_sospechoso',
} as const;

export type ClaveParametro = (typeof CLAVES_PARAMETROS)[keyof typeof CLAVES_PARAMETROS];

/**
 * Límite de plataforma, no de negocio: Health Connect no permite leer más de 30 días
 * antes del primer permiso. El parámetro `dias_atras_pasos` nunca puede superarlo.
 */
export const MAX_DIAS_ATRAS_PLATAFORMA = 30;
