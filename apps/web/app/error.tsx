'use client';

import { textos } from '@apatapo/shared';

/** Error inesperado o sin acceso (por ejemplo, un cajero quitado del comercio). */
export default function ErrorGeneral({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="angosto">
      <p className="aviso aviso-error" role="alert">
        {error.message || textos.general.errorInesperado}
      </p>
      <button type="button" onClick={reset}>
        {textos.general.reintentar}
      </button>
    </main>
  );
}
