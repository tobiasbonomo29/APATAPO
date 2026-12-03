// Elimina la cuenta de la persona que llama (obligatorio para App Store: eliminar cuenta
// dentro de la app). Borra el usuario de Auth; perfiles, pasos y movimientos se borran
// en cascada. Requiere la service role, que solo existe en el servidor.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { json } from '../_compartido/respuestas.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'metodo_no_permitido' }, 405);

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'no_autenticado' }, 401);

  const admin = createClient(url, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return json({ error: 'no_autenticado' }, 401);

  const { error: errorBorrado } = await admin.auth.admin.deleteUser(data.user.id);
  if (errorBorrado) {
    console.error('eliminar-cuenta', data.user.id, errorBorrado.message);
    return json({ error: 'no_se_pudo_eliminar' }, 500);
  }

  return json({ ok: true });
});
