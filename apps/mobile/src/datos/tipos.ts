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

export type Categoria = 'cafe' | 'comida' | 'bienestar' | 'otro';

export type ComercioResumen = {
  id: string;
  nombre: string;
  direccion: string;
  comuna: string;
  categoria: Categoria;
  lat: number;
  lng: number;
  distancia_m: number | null;
  precio_desde: number | null;
  abierto: boolean;
};

export type Tramo = { abre: string; cierra: string };
export type DiaSemana = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

export type PremioFicha = {
  id: string;
  titulo: string;
  descripcion: string;
  precio_patas: number;
  cupo_restante: number;
  motivo_no_canjeable: string | null;
};

export type FichaComercio = {
  id: string;
  nombre: string;
  direccion: string;
  comuna: string;
  categoria: Categoria;
  horario: Partial<Record<DiaSemana, Tramo[]>>;
  fotos: string[];
  lat: number;
  lng: number;
  abierto: boolean;
  frecuencia_dias: number;
  saldo: number;
  premios: PremioFicha[];
};

export type CodigoCanje = {
  canje_id: string;
  codigo: string;
  expira_en: string;
  estado: 'pendiente' | 'validado' | 'vencido' | 'cancelado';
  premio: string;
  comercio: string;
  precio_patas: number;
  saldo_antes: number;
  saldo_despues: number;
};

export type MovimientoPatas = {
  id: string;
  tipo: 'ganada' | 'bono_racha' | 'gastada' | 'vencida' | 'ajuste';
  cantidad: number;
  creado_en: string;
  detalle: string | null;
};

export type HistorialPatas = {
  saldo: number;
  ganadas: number;
  gastadas: number;
  vencidas: number;
  por_vencer: { vence_el: string; cantidad: number }[];
  movimientos: MovimientoPatas[];
};

export type CanjeHistorial = {
  id: string;
  premio: string;
  comercio: string;
  comercio_id: string;
  precio_patas: number;
  estado: 'validado' | 'pendiente';
  creado_en: string;
  validado_en: string | null;
};

export type DesafioActivo = {
  id: string;
  marca: string;
  titulo: string;
  descripcion: string;
  premio: string;
  inicio: string;
  fin: string;
  meta_pasos: number;
  aporte_minimo: number;
  requiere_meta: boolean;
  progreso_colectivo: number;
  aporte_propio: number;
  ranking_comunas: { comuna: string; pasos: number }[];
};

export type UltimoDesafio = {
  titulo: string;
  marca: string;
  premio: string;
  fin: string;
  pasos_aportados: number;
  premio_ganado: boolean;
};

export type Notificacion = {
  id: string;
  tipo: 'canje_validado' | 'premio_desafio' | 'patas_por_vencer';
  datos: Record<string, string | number | undefined>;
  leida: boolean;
  creado_en: string;
};
