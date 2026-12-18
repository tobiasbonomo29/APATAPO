import { describe, expect, it } from 'vitest';
import { urlFotoComercio } from './foto-comercio';

describe('urlFotoComercio', () => {
  it('arma la URL pública del bucket a partir de la ruta', () => {
    expect(urlFotoComercio('https://abc.supabase.co/', 'c1/f1.jpg')).toBe(
      'https://abc.supabase.co/storage/v1/object/public/comercios/c1/f1.jpg',
    );
  });

  it('deja tal cual una URL completa', () => {
    expect(urlFotoComercio('https://abc.supabase.co', 'https://cdn.ejemplo.cl/f.jpg')).toBe(
      'https://cdn.ejemplo.cl/f.jpg',
    );
  });
});
