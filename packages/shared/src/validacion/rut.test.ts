import { describe, expect, it } from 'vitest';
import { normalizarRut, rutValido } from './rut';

describe('RUT', () => {
  it('normaliza formatos comunes', () => {
    expect(normalizarRut('76.086.428-5')).toBe('76086428-5');
    expect(normalizarRut('760864285')).toBe('76086428-5');
    expect(normalizarRut(' 11.111.111-1 ')).toBe('11111111-1');
  });

  it('acepta dígito verificador K y 0', () => {
    expect(rutValido('10000013-K')).toBe(true);
    expect(normalizarRut('10000013-k')).toBe('10000013-K');
    expect(rutValido('10000004-0')).toBe(true);
  });

  it('rechaza dígito verificador incorrecto o formato inválido', () => {
    expect(normalizarRut('76.086.428-4')).toBeNull();
    expect(normalizarRut('abc')).toBeNull();
    expect(rutValido('76.086.428-5')).toBe(false);
  });
});
