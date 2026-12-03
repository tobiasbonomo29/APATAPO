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
