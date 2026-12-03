import { describe, expect, it } from 'vitest';
import { esCelularChileno, normalizarCelular } from './celular';
import { edadCumplida, esFechaValida } from './edad';
import { esquemaOnboarding } from './onboarding';

describe('normalizarCelular', () => {
  it.each([
    ['912345678', '+56912345678'],
    ['9 1234 5678', '+56912345678'],
    ['+56 9 1234-5678', '+56912345678'],
    ['56912345678', '+56912345678'],
  ])('%s → %s', (entrada, esperado) => {
    expect(normalizarCelular(entrada)).toBe(esperado);
  });

  it.each(['22345678', '+5491123456789', '91234567', '+1 202 555 0100', ''])(
    'rechaza %s',
    (entrada) => {
      expect(normalizarCelular(entrada)).toBeNull();
    },
  );

  it('solo acepta móviles chilenos en E.164', () => {
    expect(esCelularChileno('+56912345678')).toBe(true);
    expect(esCelularChileno('+56212345678')).toBe(false);
  });
});

describe('edadCumplida', () => {
  it('cumple 18 exactamente el día del cumpleaños', () => {
    expect(edadCumplida('2008-12-03', '2026-12-03')).toBe(18);
    expect(edadCumplida('2008-12-04', '2026-12-03')).toBe(17);
  });

  it('nacidos el 29 de febrero cumplen el 1 de marzo en años no bisiestos', () => {
    expect(edadCumplida('2008-02-29', '2026-02-28')).toBe(17);
    expect(edadCumplida('2008-02-29', '2026-03-01')).toBe(18);
  });
});

describe('esFechaValida', () => {
  it('rechaza fechas imposibles y formatos inválidos', () => {
    expect(esFechaValida('2001-02-30')).toBe(false);
    expect(esFechaValida('01-02-2001')).toBe(false);
    expect(esFechaValida('2000-02-29')).toBe(true);
  });
});

describe('esquemaOnboarding', () => {
  it('acepta datos válidos', () => {
    const r = esquemaOnboarding.safeParse({
      nombre: 'Ana',
      fechaNacimiento: '1990-05-10',
      comuna: 'Ñuñoa',
    });
    expect(r.success).toBe(true);
  });

  it('rechaza comuna fuera de la RM', () => {
    const r = esquemaOnboarding.safeParse({
      nombre: 'Ana',
      fechaNacimiento: '1990-05-10',
      comuna: 'Valparaíso',
    });
    expect(r.success).toBe(false);
  });
});
