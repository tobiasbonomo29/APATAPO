import { textos } from '@apatapo/shared';
import { ingresar } from './acciones';

type Props = { searchParams: Promise<{ error?: string; siguiente?: string }> };

export default async function Ingresar({ searchParams }: Props) {
  const { error, siguiente } = await searchParams;
  const t = textos.web.ingresar;
  return (
    <main className="angosto">
      <h1>{t.titulo}</h1>
      {error ? (
        <p className="aviso aviso-error" role="alert">
          {t.error}
        </p>
      ) : null}
      <form action={ingresar} className="formulario">
        <input type="hidden" name="siguiente" value={siguiente ?? '/admin'} />
        <label>
          {t.correo}
          <input name="correo" type="email" autoComplete="email" required />
        </label>
        <label>
          {t.clave}
          <input name="clave" type="password" autoComplete="current-password" required />
        </label>
        <button type="submit">{t.entrar}</button>
      </form>
    </main>
  );
}
