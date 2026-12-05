// El dueño invita a un cajero por correo. Crea el usuario de Auth si no existe (sin
// contraseña: el cajero entra al panel con un código que le llega al correo) y lo agrega
// al comercio. Crear usuarios requiere la service role, que solo existe en el servidor.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { json } from '../_compartido/respuestas.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const MAX_CAJEROS = 10;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'metodo_no_permitido' }, 405);
  const authorization = req.headers.get('Authorization');
  if (!authorization) return json({ error: 'no_autenticado', code: 'AP004' }, 401);

  const { comercio_id, correo } = (await req.json().catch(() => ({}))) as {
    comercio_id?: string;
    correo?: string;
  };
  const email = correo?.trim().toLowerCase() ?? '';
  if (!comercio_id || !CORREO.test(email))
    return json({ error: 'datos_invalidos', code: 'AP002' }, 400);

  // Con la sesión de quien llama: ¿es dueño de este comercio?
  const comoUsuario = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: esDueno } = await comoUsuario.rpc('es_de_comercio', {
    p_comercio_id: comercio_id,
    p_solo_dueno: true,
  });
  if (esDueno !== true) return json({ error: 'no_autorizado', code: 'AP018' }, 403);

  const admin = createClient(url, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { count } = await admin
    .from('usuarios_comercio')
    .select('id', { count: 'exact', head: true })
    .eq('comercio_id', comercio_id)
    .eq('rol', 'cajero');
  if ((count ?? 0) >= MAX_CAJEROS) return json({ error: 'datos_invalidos', code: 'AP002' }, 400);

  let { data: userId } = await admin.rpc('usuario_por_correo', { p_correo: email });
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (error || !data.user) return json({ error: 'no_se_pudo_crear' }, 500);
    userId = data.user.id;
  }

  const { error } = await admin.rpc('agregar_cajero', {
    p_comercio_id: comercio_id,
    p_user_id: userId,
    p_correo: email,
  });
  if (error) return json({ error: 'no_se_pudo_agregar' }, 500);
  return json({ ok: true });
});
