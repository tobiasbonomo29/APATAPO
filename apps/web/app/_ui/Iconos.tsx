import type { ReactNode } from 'react';

/** Íconos de línea (24×24, trazo 2). Siempre decorativos: el texto va al lado. */
function Icono({ children }: { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const IconoPasos = () => (
  <Icono>
    <path d="M7 16c-1.7 0-3-1.6-3-4.5S5.3 6 7 6s2.5 2 2.5 4.5S8.7 16 7 16z" />
    <path d="M17 20c-1.7 0-2.5-2-2.5-4.5S15.3 10 17 10s3 1.6 3 4.5S18.7 20 17 20z" />
  </Icono>
);
export const IconoPata = () => (
  <Icono>
    <circle cx="12" cy="15" r="4" />
    <circle cx="6" cy="9" r="1.6" />
    <circle cx="10" cy="5.5" r="1.6" />
    <circle cx="14.5" cy="5.5" r="1.6" />
    <circle cx="18.5" cy="9" r="1.6" />
  </Icono>
);
export const IconoMapa = () => (
  <Icono>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Icono>
);
export const IconoCodigo = () => (
  <Icono>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M7 12h.01M10.5 12h.01M14 12h.01M17.5 12h.01" />
  </Icono>
);
export const IconoTrofeo = () => (
  <Icono>
    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
    <path d="M17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3" />
  </Icono>
);
export const IconoEscudo = () => (
  <Icono>
    <path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6l8-3z" />
    <path d="M9 12l2 2 4-4" />
  </Icono>
);
export const IconoGrafico = () => (
  <Icono>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Icono>
);
export const IconoPersonas = () => (
  <Icono>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" />
  </Icono>
);
export const IconoAjustes = () => (
  <Icono>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Icono>
);
export const IconoCheck = () => (
  <Icono>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icono>
);
export const IconoFlecha = () => (
  <Icono>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icono>
);
