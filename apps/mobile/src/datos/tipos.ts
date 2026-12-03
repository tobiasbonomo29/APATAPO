/**
 * Tipos de las respuestas del servidor. Provisorios hasta generar los tipos de Supabase
 * (`pnpm db:types`, requiere Docker); después se reemplazan por los generados.
 */
export type Perfil = {
  id: string;
  nombre: string | null;
  comuna: string | null;
  celular: string | null;
  celular_verificado: boolean;
  fecha_nacimiento: string | null;
  estado: 'activo' | 'en_revision' | 'bloqueado';
};

export type ResumenInicio = {
  nombre: string | null;
  celular_verificado: boolean;
  saldo: number;
  hoy: { fecha: string; pasos: number; patas: number };
  meta_pasos: number;
  tope_patas: number;
  pasos_por_pata: number;
  racha: {
    pasos_minimos: number;
    bono_patas: number;
    dias: { fecha: string; pasos: number; cumple: boolean }[];
  };
};

export type ResultadoSync = {
  dias_procesados: number;
  patas_otorgadas: number;
};
