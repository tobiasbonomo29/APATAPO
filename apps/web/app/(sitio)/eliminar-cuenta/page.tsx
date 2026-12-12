import { documentosLegales, textos } from '@apatapo/shared';
import type { Metadata } from 'next';
import { DocumentoLegal } from '../../_ui/DocumentoLegal';

const documento = documentosLegales.eliminarCuenta;

export const metadata: Metadata = {
  title: `${documento.titulo} · ${textos.general.nombreApp}`,
  description: documento.bajada,
};

export default function EliminarCuenta() {
  return <DocumentoLegal documento={documento} />;
}
