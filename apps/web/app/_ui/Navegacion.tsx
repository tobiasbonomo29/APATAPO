'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * Menú de pestañas del panel y del backoffice. Marca la sección actual con aria-current;
 * `raiz` es la ruta que solo se marca si coincide exacta (por ejemplo /admin).
 */
export function Navegacion({
  etiqueta,
  items,
  raiz,
}: {
  etiqueta: string;
  items: { href: string; texto: string }[];
  raiz: string;
}) {
  const ruta = usePathname();
  const activo = (href: string) =>
    href === raiz ? ruta === href : ruta === href || ruta.startsWith(`${href}/`);

  return (
    <nav className="menu" aria-label={etiqueta}>
      {items.map((m) => (
        <Link
          key={m.href}
          href={m.href as Route}
          aria-current={activo(m.href) ? 'page' : undefined}
        >
          {m.texto}
        </Link>
      ))}
    </nav>
  );
}
