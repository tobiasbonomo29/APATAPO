'use client';

import { COMUNAS_RM, mensajeDeError, textos } from '@apatapo/shared';
import { useActionState } from 'react';
import { CamposHorario } from '../Horario';
import { registrarComercio, type EstadoRegistro } from './acciones';

const r = textos.web.panel.registro;
const categorias = textos.web.admin.comercios.categorias;

const ERRORES: Record<string, string> = {
  rut: r.rutInvalido,
  direccion: r.direccionNoEncontrada,
  geocodificacion: r.geocodificacionNoDisponible,
};

const INICIAL: EstadoRegistro = { error: null, valores: {}, intento: 0 };

export function FormularioRegistro() {
  const [estado, accion, pendiente] = useActionState(registrarComercio, INICIAL);
  const v = estado.valores;
  return (
    <>
      {estado.error ? (
        <p className="aviso aviso-error" role="alert">
          {ERRORES[estado.error] ?? mensajeDeError(estado.error)}
        </p>
      ) : null}
      {/* La key vuelve a montar el formulario con lo que se había escrito. */}
      <form key={estado.intento} action={accion} className="formulario">
        <label>
          {r.nombre}
          <input name="nombre" required minLength={2} maxLength={80} defaultValue={v.nombre} />
        </label>
        <label>
          {r.rut}
          <input
            name="rut"
            required
            placeholder="76.086.428-5"
            defaultValue={v.rut}
            aria-invalid={estado.error === 'rut' || undefined}
          />
        </label>
        <label>
          {r.direccion}
          <input
            name="direccion"
            required
            minLength={5}
            autoComplete="street-address"
            defaultValue={v.direccion}
            aria-invalid={estado.error === 'direccion' || undefined}
          />
        </label>
        <label>
          {r.comuna}
          <select name="comuna" required defaultValue={v.comuna ?? ''}>
            <option value="" disabled>
              —
            </option>
            {COMUNAS_RM.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          {r.categoria}
          <select name="categoria" defaultValue={v.categoria || 'cafe'}>
            {Object.entries(categorias).map(([k, nombre]) => (
              <option key={k} value={k}>
                {nombre}
              </option>
            ))}
          </select>
        </label>
        <CamposHorario horario={estado.horario} />
        <button type="submit" disabled={pendiente}>
          {r.enviar}
        </button>
      </form>
    </>
  );
}
