import { resultado } from '../../lib/admin';

export function Aviso({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const r = resultado(sp);
  if (!r) return null;
  return (
    <p className={`aviso aviso-${r.tipo}`} role={r.tipo === 'error' ? 'alert' : 'status'}>
      {r.texto}
    </p>
  );
}
