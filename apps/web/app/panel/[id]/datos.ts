import { cache } from 'react';
import { leer } from '../../../lib/datos';
import type { Horario } from '../../../lib/horario';

export type Premio = {
  id: string;
  titulo: string;
  descripcion: string;
  precio_patas: number;
  cupo_diario: number;
  activo: boolean;
  cupo_usado_hoy: number;
};

export type PanelComercio = {
  id: string;
  nombre: string;
  rut: string;
  direccion: string;
  comuna: string;
  categoria: string;
  estado: 'pendiente' | 'aprobado' | 'pausado' | 'rechazado';
  horario: Horario;
  /** Rutas dentro del bucket "comercios" (ver urlFotoComercio). La primera es la portada. */
  fotos: string[];
  abierto: boolean;
  rol: 'dueno' | 'cajero';
  premios: Premio[];
};

/** Una sola lectura por request, compartida entre el layout y la página. */
export const panelComercio = cache((id: string) =>
  leer<PanelComercio>('panel_comercio', { p_comercio_id: id }),
);
