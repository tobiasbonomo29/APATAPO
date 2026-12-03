import { describe, expect, it } from 'vitest';
import { agruparPasosPorDia, completarDias, type RegistroPasos } from './agrupar';

const r = (iso: string, pasos: number, origen = 'fit', manual = false): RegistroPasos => ({
  inicio: new Date(iso),
  pasos,
  origen,
  manual,
});

describe('agruparPasosPorDia', () => {
  it('suma los registros de una misma app por día de Chile', () => {
    expect(
      agruparPasosPorDia([
        r('2027-01-15T12:00:00Z', 1000),
        r('2027-01-15T18:00:00Z', 2500),
        // 23:30 del 15 en Chile (02:30 UTC del 16)
        r('2027-01-16T02:30:00Z', 500),
        r('2027-01-16T12:00:00Z', 700),
      ]),
    ).toEqual([
      { fecha: '2027-01-15', pasos: 4000, fuente: 'fit' },
      { fecha: '2027-01-16', pasos: 700, fuente: 'fit' },
    ]);
  });

  it('descarta los pasos ingresados a mano', () => {
    expect(
      agruparPasosPorDia([
        r('2027-01-15T12:00:00Z', 3000),
        r('2027-01-15T13:00:00Z', 20000, 'fit', true),
      ]),
    ).toEqual([{ fecha: '2027-01-15', pasos: 3000, fuente: 'fit' }]);
  });

  it('con varias apps el mismo día se queda con la que más pasos tiene, sin sumarlas', () => {
    expect(
      agruparPasosPorDia([
        r('2027-01-15T12:00:00Z', 5000, 'fit'),
        r('2027-01-15T12:00:00Z', 5200, 'samsung'),
        r('2027-01-15T15:00:00Z', 300, 'fit'),
      ]),
    ).toEqual([{ fecha: '2027-01-15', pasos: 5300, fuente: 'fit' }]);
  });

  it('ignora valores negativos o inválidos', () => {
    expect(
      agruparPasosPorDia([r('2027-01-15T12:00:00Z', -10), r('2027-01-15T12:00:00Z', NaN)]),
    ).toEqual([]);
  });
});

describe('completarDias', () => {
  it('rellena con 0 los días sin datos', () => {
    expect(
      completarDias(
        [{ fecha: '2027-01-02', pasos: 10, fuente: 'x' }],
        ['2027-01-01', '2027-01-02'],
        'x',
      ),
    ).toEqual([
      { fecha: '2027-01-01', pasos: 0, fuente: 'x' },
      { fecha: '2027-01-02', pasos: 10, fuente: 'x' },
    ]);
  });
});
