import { describe, expect, it } from 'vitest';
import { fechaChile } from './fechas';

describe('fechaChile', () => {
  it('usa el día de Chile y no el de UTC (verano, UTC-3)', () => {
    // 02:30 UTC del 15 de enero = 23:30 del 14 de enero en Chile
    expect(fechaChile(new Date('2027-01-15T02:30:00Z'))).toBe('2027-01-14');
    // 03:00 UTC del 15 de enero = 00:00 del 15 de enero en Chile
    expect(fechaChile(new Date('2027-01-15T03:00:00Z'))).toBe('2027-01-15');
  });

  it('usa el día de Chile en invierno (UTC-4)', () => {
    // 03:30 UTC del 10 de julio = 23:30 del 9 de julio en Chile
    expect(fechaChile(new Date('2026-07-10T03:30:00Z'))).toBe('2026-07-09');
    expect(fechaChile(new Date('2026-07-10T04:00:00Z'))).toBe('2026-07-10');
  });
});
