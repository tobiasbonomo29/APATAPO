/** Fechas para mostrar, siempre en hora de Chile. */
export const fechaCorta = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso).toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
    timeZone: 'America/Santiago',
  });

export const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-CL', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Santiago',
  });

/** Celular chileno legible: 56912345678 → +56 9 1234 5678. Otros formatos quedan igual. */
export const celularLegible = (celular: string) => {
  const d = celular.replace(/\D/g, '');
  const m = /^56(9)(\d{4})(\d{4})$/.exec(d);
  return m ? `+56 ${m[1]} ${m[2]} ${m[3]}` : `+${d}`;
};
