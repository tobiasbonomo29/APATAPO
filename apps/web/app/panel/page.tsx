import { textos } from '@apatapo/shared';
import type { Route } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { leer } from '../../lib/datos';
import { salir } from '../ingresar/acciones';
import { Logo } from '../_ui/Logo';

const t = textos.web.panel;

type MiComercio = { id: string; nombre: string; estado: string; rol: string };

/** Entrada al panel: sin comercio → registro; con uno → directo a él; con varios → elegir. */
export default async function Panel() {
  const comercios = await leer<MiComercio[]>('mis_comercios');
  if (comercios.length === 1) redirect(`/panel/${comercios[0]!.id}` as Route);

  return (
    <div className="ingreso">
      <main className="angosto">
        <Logo />
        <h1>{t.titulo}</h1>
        {comercios.length === 0 ? (
          <>
            <p>{t.sinComercios}</p>
            <Link href="/panel/registro" className="boton">
              {t.registrarComercio}
            </Link>
          </>
        ) : (
          <>
            <h2>{t.elegir}</h2>
            <ul className="lista">
              {comercios.map((c) => (
                <li key={c.id}>
                  <Link href={`/panel/${c.id}` as Route}>
                    {c.nombre} · {t.roles[c.rol]}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        <form action={salir}>
          <button type="submit" className="secundario">
            {textos.web.ingresar.salir}
          </button>
        </form>
      </main>
    </div>
  );
}
