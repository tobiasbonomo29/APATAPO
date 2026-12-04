// Envía por Expo Notifications el aviso recién creado en public.notificaciones. La llama
// la base con pg_net (trigger notificaciones_enviar_push) y un secreto compartido.
// El texto sale de packages/shared, igual que en la pantalla de Notificaciones de la app.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { textos } from '../../../packages/shared/src/textos/es-CL.ts';
import { json } from '../_compartido/respuestas.ts';

const url = Deno.env.get('SUPABASE_URL')!;
const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const secreto = Deno.env.get('PUSH_WEBHOOK_SECRET') ?? '';
const tokenExpo = Deno.env.get('EXPO_ACCESS_TOKEN');

const EXPO_PUSH = 'https://exp.host/--/api/v2/push/send';

type Datos = Record<string, string | number | undefined>;

function contenido(tipo: string, datos: Datos): { titulo: string; cuerpo: string } | null {
  const t = textos.notificaciones;
  switch (tipo) {
    case 'canje_validado':
      return t.canjeValidado(datos as never);
    case 'premio_desafio':
      return t.premioDesafio(datos as never);
    case 'patas_por_vencer':
      return t.patasPorVencer(datos as never);
    default:
      return null;
  }
}

/** Comparación en tiempo constante para no filtrar el secreto por tiempos de respuesta. */
function igual(a: string, b: string): boolean {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let r = 0;
  for (let i = 0; i < ea.length; i++) r |= ea[i]! ^ eb[i]!;
  return r === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'metodo_no_permitido' }, 405);
  const auth = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!secreto || !igual(auth, secreto)) return json({ error: 'no_autorizado' }, 401);

  const { notificacion_id } = (await req.json().catch(() => ({}))) as { notificacion_id?: string };
  if (!notificacion_id) return json({ error: 'datos_invalidos' }, 400);

  const admin = createClient(url, serviceRole, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: aviso } = await admin
    .from('notificaciones')
    .select('id, perfil_id, tipo, datos')
    .eq('id', notificacion_id)
    .maybeSingle();
  if (!aviso) return json({ enviados: 0 });

  const texto = contenido(aviso.tipo as string, (aviso.datos ?? {}) as Datos);
  if (!texto) return json({ enviados: 0 });

  const { data: tokens } = await admin
    .from('tokens_push')
    .select('token')
    .eq('perfil_id', aviso.perfil_id);
  if (!tokens?.length) return json({ enviados: 0 });

  const mensajes = tokens.map(({ token }) => ({
    to: token as string,
    title: texto.titulo,
    body: texto.cuerpo,
    sound: 'default',
    channelId: 'avisos',
    data: { url: '/notificaciones', notificacion_id: aviso.id },
  }));

  const r = await fetch(EXPO_PUSH, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(tokenExpo ? { Authorization: `Bearer ${tokenExpo}` } : {}),
    },
    body: JSON.stringify(mensajes),
  });
  if (!r.ok) return json({ error: 'expo', status: r.status }, 502);

  // Tokens que Expo reporta como dados de baja (app desinstalada): se borran.
  const { data: tickets } = (await r.json()) as {
    data?: { status: string; details?: { error?: string } }[];
  };
  const muertos = mensajes
    .filter((_, i) => tickets?.[i]?.details?.error === 'DeviceNotRegistered')
    .map((m) => m.to);
  if (muertos.length) await admin.from('tokens_push').delete().in('token', muertos);

  return json({ enviados: mensajes.length - muertos.length });
});
