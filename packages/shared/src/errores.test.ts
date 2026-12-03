import { describe, expect, it } from 'vitest';
import { CODIGOS_ERROR, errorDeNegocio, mensajeDeError } from './errores';
import { textos } from './textos/es-CL';

describe('errores de negocio', () => {
  it('cada código de Postgres tiene un texto para la persona', () => {
    for (const error of Object.values(CODIGOS_ERROR)) {
      expect(textos.errores[error], error).toBeTruthy();
    }
  });

  it('traduce códigos conocidos y usa un texto genérico para el resto', () => {
    expect(errorDeNegocio('AP013')).toBe('saldo_insuficiente');
    expect(mensajeDeError('AP001')).toBe(textos.errores.menor_de_edad);
    expect(mensajeDeError('23505')).toBe(textos.general.errorInesperado);
    expect(mensajeDeError(undefined)).toBe(textos.general.errorInesperado);
  });
});
