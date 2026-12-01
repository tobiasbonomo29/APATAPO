import { describe, expect, it } from 'vitest';
import { relacionDeContraste } from './contraste';
import { paresDeContraste } from './tokens';

describe('tokens de diseño', () => {
  it.each(paresDeContraste)('%s sobre %s cumple contraste 4.5:1', (texto, fondo) => {
    expect(relacionDeContraste(texto, fondo)).toBeGreaterThanOrEqual(4.5);
  });

  it('calcula bien los extremos', () => {
    expect(relacionDeContraste('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(relacionDeContraste('#FFFFFF', '#FFFFFF')).toBe(1);
  });
});
