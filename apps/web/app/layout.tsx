import { textos, tokens } from '@apatapo/shared';
import type { Metadata } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: textos.general.nombreApp,
};

/** Expone los tokens de diseño provisorios como variables CSS. */
const variablesTema = {
  '--color-fondo': tokens.color.fondo,
  '--color-superficie': tokens.color.superficie,
  '--color-texto': tokens.color.texto,
  '--color-texto-secundario': tokens.color.textoSecundario,
  '--color-primario': tokens.color.primario,
  '--color-error': tokens.color.error,
  '--color-borde': tokens.color.borde,
  '--espacio-sm': `${tokens.espacio.sm}px`,
  '--espacio-md': `${tokens.espacio.md}px`,
  '--espacio-lg': `${tokens.espacio.lg}px`,
  '--tactil-minimo': `${tokens.tactilMinimo}px`,
} as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CL" style={variablesTema}>
      <body>{children}</body>
    </html>
  );
}
