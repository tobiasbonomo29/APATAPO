import { textos } from '@apatapo/shared';

/** Isotipo de APATAPO: huella sobre el cuadro lima. Decorativo cuando va junto al nombre. */
export function Isotipo({ tamano = 32 }: { tamano?: number }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className="isotipo"
    >
      <rect width="32" height="32" rx="9" fill="var(--color-primario)" />
      <g transform="translate(4 4)" fill="var(--color-noche)">
        <path d="M11.6 9.2c-2.9 0-4.5 2.5-4.5 5.7 0 2.1.7 3.5 1.4 4.6.6.9.9 2.5 2.9 2.5 2.1 0 3-1.5 3-3.3 0-1.4 1.6-2.5 1.6-4.7 0-2.7-1.6-4.8-4.4-4.8z" />
        <circle cx="15.6" cy="4.6" r="2.1" />
        <circle cx="11.9" cy="3.4" r="1.6" />
        <circle cx="8.8" cy="4.2" r="1.35" />
        <circle cx="6.5" cy="6.1" r="1.15" />
      </g>
    </svg>
  );
}

/** Logo completo (isotipo + nombre). */
export function Logo({ tamano = 32 }: { tamano?: number }) {
  return (
    <span className="logo">
      <Isotipo tamano={tamano} />
      <span className="logo-nombre">{textos.general.nombreApp}</span>
    </span>
  );
}
