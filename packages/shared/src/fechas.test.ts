import { describe, expect, it } from 'vitest';
import { fechaChile, inicioDelDiaChile, sumarDias } from './fechas';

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

describe('sumarDias', () => {
  it('cruza meses y años', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2027-03-01', -1)).toBe('2027-02-28');
  });
});

describe('inicioDelDiaChile', () => {
  it('en verano el día empieza a las 03:00 UTC', () => {
    expect(inicioDelDiaChile('2027-01-15').toISOString()).toBe('2027-01-15T03:00:00.000Z');
  });

  it('en invierno el día empieza a las 04:00 UTC', () => {
    expect(inicioDelDiaChile('2026-07-10').toISOString()).toBe('2026-07-10T04:00:00.000Z');
  });

  it('siempre cae en el mismo día calendario de Chile', () => {
    for (let i = 0; i < 400; i++) {
      const fecha = sumarDias('2026-01-01', i);
      expect(fechaChile(inicioDelDiaChile(fecha))).toBe(fecha);
    }
  });
});
