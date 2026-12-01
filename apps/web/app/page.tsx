import { textos } from '@apatapo/shared';
import Link from 'next/link';

export default function Home() {
  return (
    <main>
      <h1>{textos.general.nombreApp}</h1>
      <nav aria-label="Secciones">
        <ul>
          <li>
            <Link href="/panel">{textos.web.panel.titulo}</Link>
          </li>
          <li>
            <Link href="/admin">{textos.web.admin.titulo}</Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
