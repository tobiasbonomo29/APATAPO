import { router } from 'expo-router';
import type { CodigoCanje } from '../datos/tipos';

/** Abre la pantalla del código de canje. `reemplazar`: sin dejar la pantalla actual en el historial. */
export function abrirCodigo(c: CodigoCanje, premioId: string, reemplazar = false) {
  const destino = {
    pathname: '/canje/[id]' as const,
    params: {
      id: c.canje_id,
      codigo: c.codigo,
      expiraEn: c.expira_en,
      premio: c.premio,
      premioId,
      comercio: c.comercio,
      saldoAntes: String(c.saldo_antes),
      saldoDespues: String(c.saldo_despues),
    },
  };
  if (reemplazar) router.replace(destino);
  else router.push(destino);
}
