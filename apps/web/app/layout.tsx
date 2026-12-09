import { textos, tokens } from '@apatapo/shared';
import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import type { CSSProperties, ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: textos.general.nombreApp,
  description: textos.web.sitio.descripcion,
};

export const viewport: Viewport = {
  themeColor: tokens.color.fondo,
};

/** Fuentes de marca. next/font las sirve desde el propio sitio (sin pedidos a Google). */
const fuenteTitulo = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--fuente-titulo',
  display: 'swap',
});
const fuenteCuerpo = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--fuente-cuerpo',
  display: 'swap',
});

const kebab = (s: string) => s.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`);

/** Expone los tokens de diseño compartidos como variables CSS (--color-*, --espacio-*, --radio-*). */
const variablesTema = {
  ...Object.fromEntries(
    Object.entries(tokens.color).map(([clave, valor]) => [`--color-${kebab(clave)}`, valor]),
  ),
  ...Object.fromEntries(
    Object.entries(tokens.espacio).map(([clave, valor]) => [`--espacio-${clave}`, `${valor}px`]),
  ),
  ...Object.fromEntries(
    Object.entries(tokens.radio).map(([clave, valor]) => [`--radio-${clave}`, `${valor}px`]),
  ),
  '--tactil-minimo': `${tokens.tactilMinimo}px`,
} as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es-CL"
      data-scroll-behavior="smooth"
      style={variablesTema}
      className={`${fuenteTitulo.variable} ${fuenteCuerpo.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
