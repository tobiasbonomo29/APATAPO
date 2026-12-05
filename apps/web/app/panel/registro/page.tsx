import { COMUNAS_RM, mensajeDeError, textos } from '@apatapo/shared';
import { CamposHorario } from '../Horario';
import { registrarComercio } from './acciones';

const r = textos.web.panel.registro;
const categorias = textos.web.admin.comercios.categorias;

const ERRORES: Record<string, string> = {
  rut: r.rutInvalido,
  direccion: r.direccionNoEncontrada,
  geocodificacion: r.geocodificacionNoDisponible,
};

export default async function Registro({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main className="angosto">
      <h1>{r.titulo}</h1>
      <p>{r.ayuda}</p>
      {error ? (
        <p className="aviso aviso-error" role="alert">
          {ERRORES[error] ?? mensajeDeError(error)}
        </p>
      ) : null}
      <form action={registrarComercio} className="formulario">
        <label>
          {r.nombre}
          <input name="nombre" required minLength={2} maxLength={80} />
        </label>
        <label>
          {r.rut}
          <input name="rut" required placeholder="76.086.428-5" />
        </label>
        <label>
          {r.direccion}
          <input name="direccion" required minLength={5} autoComplete="street-address" />
        </label>
        <label>
          {r.comuna}
          <select name="comuna" required defaultValue="">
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
          <select name="categoria" defaultValue="cafe">
            {Object.entries(categorias).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <CamposHorario />
        <button type="submit">{r.enviar}</button>
      </form>
    </main>
  );
}
