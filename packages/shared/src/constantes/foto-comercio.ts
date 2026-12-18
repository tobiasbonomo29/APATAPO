/**
 * Foto del local. Vive en el bucket público "comercios" de Supabase Storage, en la carpeta
 * con el id del comercio. La base guarda la ruta dentro del bucket, no la URL: la URL se
 * arma con la URL de Supabase de cada entorno. Los límites los aplica también Storage
 * (migración _storage_fotos_comercios).
 */
export const FOTO_COMERCIO = {
  bucket: 'comercios',
  maxBytes: 5 * 1024 * 1024,
  /** Tipo MIME aceptado → extensión del archivo. */
  extensiones: {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  } as Readonly<Record<string, string>>,
} as const;

/** URL pública de una foto de comercio. Las URL completas (datos antiguos) se devuelven tal cual. */
export function urlFotoComercio(supabaseUrl: string, ruta: string): string {
  if (/^https?:\/\//.test(ruta)) return ruta;
  const base = supabaseUrl.replace(/\/+$/, '');
  return `${base}/storage/v1/object/public/${FOTO_COMERCIO.bucket}/${ruta}`;
}
