import { textos } from '@apatapo/shared';
import Link from 'next/link';
import { Logo } from '../_ui/Logo';
import { enviarCodigo, ingresar, verificarCodigo } from './acciones';

type Props = {
  searchParams: Promise<{
    error?: string;
    siguiente?: string;
    paso?: string;
    correo?: string;
    modo?: string;
    nuevo?: string;
  }>;
};

const t = textos.web.ingresar;

const ERRORES: Record<string, string> = {
  clave: t.error,
  codigo: t.errorCodigo,
  envio: t.errorEnvio,
};

export default async function Ingresar({ searchParams }: Props) {
  const { error, siguiente = '/panel', paso, correo, modo, nuevo } = await searchParams;
  const conClave = modo === 'clave';
  const base = { siguiente, ...(nuevo ? { nuevo } : {}) };

  return (
    <div className="ingreso">
      <main className="angosto">
        <Link href="/" className="sitio-logo" aria-label={textos.general.nombreApp}>
          <Logo />
        </Link>
        <h1>{nuevo ? textos.web.panel.registro.titulo : t.titulo}</h1>
        {nuevo && paso !== 'codigo' ? <p>{t.registroAyuda}</p> : null}
        {error && ERRORES[error] ? (
          <p className="aviso aviso-error" role="alert">
            {ERRORES[error]}
          </p>
        ) : null}

        {conClave ? (
          <form action={ingresar} className="formulario">
            <input type="hidden" name="siguiente" value={siguiente} />
            <label>
              {t.correo}
              <input name="correo" type="email" autoComplete="email" required />
            </label>
            <label>
              {t.clave}
              <input name="clave" type="password" autoComplete="current-password" required />
            </label>
            <button type="submit">{t.entrar}</button>
            <Link href={{ pathname: '/ingresar', query: base }}>{t.conCodigo}</Link>
          </form>
        ) : paso === 'codigo' && correo ? (
          <form action={verificarCodigo} className="formulario">
            <p role="status">{t.codigoEnviado(correo)}</p>
            <input type="hidden" name="siguiente" value={siguiente} />
            <input type="hidden" name="correo" value={correo} />
            <label>
              {t.codigo}
              <input
                name="codigo"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
              />
            </label>
            <button type="submit">{t.verificar}</button>
            <Link href={{ pathname: '/ingresar', query: base }}>{t.otroCorreo}</Link>
          </form>
        ) : (
          <form action={enviarCodigo} className="formulario">
            <input type="hidden" name="siguiente" value={siguiente} />
            {nuevo ? <input type="hidden" name="nuevo" value="1" /> : null}
            <label>
              {t.correo}
              <input name="correo" type="email" autoComplete="email" required />
            </label>
            <button type="submit">{t.enviarCodigo}</button>
            {nuevo ? null : (
              <Link href={{ pathname: '/ingresar', query: { ...base, modo: 'clave' } }}>
                {t.conClave}
              </Link>
            )}
          </form>
        )}
      </main>
    </div>
  );
}
