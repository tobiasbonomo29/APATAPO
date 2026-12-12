import { documentosLegales, textos } from '@apatapo/shared';
import type { Metadata } from 'next';
import { DocumentoLegal } from '../../_ui/DocumentoLegal';

const documento = documentosLegales.soporte;

export const metadata: Metadata = {
  title: `${documento.titulo} · ${textos.general.nombreApp}`,
  description: documento.bajada,
};

export default function Soporte() {
  return <DocumentoLegal documento={documento} />;
}
