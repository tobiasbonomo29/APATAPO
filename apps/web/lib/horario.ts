export const DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'] as const;
export type Dia = (typeof DIAS)[number];
export type Horario = Partial<Record<Dia, { abre: string; cierra: string }[]>>;

/** Un tramo por día desde el formulario (campos abre_lun, cierra_lun, cerrado_lun...). */
export function horarioDesdeFormulario(f: FormData): Horario {
  const h: Horario = {};
  for (const d of DIAS) {
    const abre = String(f.get(`abre_${d}`) ?? '');
    const cierra = String(f.get(`cierra_${d}`) ?? '');
    h[d] =
      f.get(`cerrado_${d}`) === 'on' || !abre || !cierra
        ? []
        : [{ abre, cierra: cierra === '00:00' ? '24:00' : cierra }];
  }
  return h;
}
