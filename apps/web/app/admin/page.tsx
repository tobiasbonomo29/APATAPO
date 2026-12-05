import { textos } from '@apatapo/shared';
import Link from 'next/link';
import { leer, numero } from '../../lib/admin';

const t = textos.web.admin;

type Resumen = {
  comercios_pendientes: number;
  alertas_abiertas: number;
  personas: number;
  canjes_hoy: number;
  desafio_activo: string | null;
};

export default async function AdminResumen() {
  const r = await leer<Resumen>('admin_resumen');
  return (
    <>
      <h1>{t.menu.resumen}</h1>
      <div className="tarjetas">
        <Link href="/admin/comercios?estado=pendiente" className="tarjeta">
          <span>{t.resumen.comerciosPendientes}</span>
          <strong>{numero(r.comercios_pendientes)}</strong>
        </Link>
        <Link href="/admin/alertas" className="tarjeta">
          <span>{t.resumen.alertasAbiertas}</span>
          <strong>{numero(r.alertas_abiertas)}</strong>
        </Link>
        <Link href="/admin/usuarios" className="tarjeta">
          <span>{t.resumen.personas}</span>
          <strong>{numero(r.personas)}</strong>
        </Link>
        <Link href="/admin/canjes" className="tarjeta">
          <span>{t.resumen.canjesHoy}</span>
          <strong>{numero(r.canjes_hoy)}</strong>
        </Link>
        <Link href="/admin/desafios" className="tarjeta">
          <span>{t.resumen.desafioActivo}</span>
          <strong>{r.desafio_activo ?? t.resumen.ninguno}</strong>
        </Link>
      </div>
    </>
  );
}
