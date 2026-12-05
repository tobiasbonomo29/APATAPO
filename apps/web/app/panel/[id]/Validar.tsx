'use client';

import { mensajeDeError, textos } from '@apatapo/shared';
import { useActionState, useEffect, useRef } from 'react';
import { validarCodigo, type ResultadoValidacion } from './acciones';

const v = textos.web.panel.validar;

export function Validar({ comercioId }: { comercioId: string }) {
  const [resultado, accion, pendiente] = useActionState<ResultadoValidacion, FormData>(
    validarCodigo,
    { estado: 'inicial' },
  );
  const campo = useRef<HTMLInputElement>(null);

  // Después de cada respuesta, el campo queda vacío y listo para el siguiente código.
  useEffect(() => {
    if (resultado.estado === 'inicial') return;
    if (campo.current) {
      campo.current.value = '';
      campo.current.focus();
    }
  }, [resultado]);

  return (
    <>
      <form action={accion} className="validar">
        <input type="hidden" name="comercio_id" value={comercioId} />
        <label htmlFor="codigo" className="sr-only">
          {v.campo}
        </label>
        <input
          ref={campo}
          id="codigo"
          name="codigo"
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{4}"
          maxLength={4}
          required
          autoFocus
          aria-label={v.campo}
          className="codigo"
        />
        <button type="submit" disabled={pendiente}>
          {v.boton}
        </button>
      </form>
      <div aria-live="assertive" className="resultado-zona">
        {resultado.estado === 'valido' ? (
          <p className="resultado resultado-ok">
            {v.valido(resultado.premio)}
            <small>{resultado.codigo}</small>
          </p>
        ) : resultado.estado === 'invalido' ? (
          <p className="resultado resultado-error">
            {resultado.motivo === 'saldo_insuficiente' ? v.saldoInsuficiente : v.invalido}
            <small>{resultado.codigo}</small>
          </p>
        ) : resultado.estado === 'error' ? (
          <p className="resultado resultado-error">{mensajeDeError(resultado.mensaje)}</p>
        ) : null}
      </div>
    </>
  );
}
