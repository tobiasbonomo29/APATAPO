// Solo se importa desde acciones de servidor: la clave nunca llega al navegador.
/**
 * Geocodificación de la dirección de un comercio (único uso pago de Google, CLAUDE.md
 * sección 3). La clave es solo de servidor y se restringe a la Geocoding API.
 */
export async function geocodificar(
  direccion: string,
  comuna: string,
): Promise<{ lat: number; lng: number } | 'no_encontrada' | 'no_disponible'> {
  const clave = process.env.GOOGLE_GEOCODING_API_KEY;
  if (!clave) return 'no_disponible';
  const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  url.searchParams.set('address', `${direccion}, ${comuna}, Región Metropolitana, Chile`);
  url.searchParams.set('components', 'country:CL');
  url.searchParams.set('language', 'es');
  url.searchParams.set('key', clave);
  try {
    const r = await fetch(url, { cache: 'no-store' });
    const datos = (await r.json()) as {
      status: string;
      results: { geometry: { location: { lat: number; lng: number } }; partial_match?: boolean }[];
    };
    if (datos.status === 'ZERO_RESULTS') return 'no_encontrada';
    const primero = datos.results[0];
    if (datos.status !== 'OK' || !primero) return 'no_disponible';
    return primero.geometry.location;
  } catch {
    return 'no_disponible';
  }
}
