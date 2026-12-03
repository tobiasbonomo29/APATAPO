// Send SMS hook de Supabase Auth. Supabase genera el OTP y llama a esta función para
// enviarlo. El proveedor se elige con SMS_PROVEEDOR, así que cambiar de Twilio a WhatsApp
// (Telvoice, Infovip) es agregar un proveedor acá, sin tocar la app.
//
// Defensas contra SMS pumping: firma del webhook obligatoria y solo celulares chilenos.
// El rate limiting por número e IP lo aplica Supabase Auth (auth.rate_limit.sms_sent y
// auth.sms.max_frequency).
import { Webhook } from 'npm:standardwebhooks@1.0.0';
import { errorDeHook, json } from '../_compartido/respuestas.ts';
import { proveedores } from './proveedores.ts';

const CELULAR_CL = /^\+569\d{8}$/;

type Payload = {
  user: { id: string; phone: string };
  sms: { otp: string };
};

Deno.serve(async (req) => {
  const secreto = Deno.env.get('SEND_SMS_HOOK_SECRETS')?.replace('v1,whsec_', '');
  if (!secreto) return errorDeHook(500, 'Hook sin configurar');

  const cuerpo = await req.text();
  let payload: Payload;
  try {
    payload = new Webhook(secreto).verify(cuerpo, Object.fromEntries(req.headers)) as Payload;
  } catch {
    return errorDeHook(401, 'Firma inválida');
  }

  const telefono = payload.user.phone.startsWith('+')
    ? payload.user.phone
    : `+${payload.user.phone}`;
  if (!CELULAR_CL.test(telefono)) {
    return errorDeHook(400, 'Solo se aceptan celulares de Chile');
  }

  const nombre = Deno.env.get('SMS_PROVEEDOR') ?? 'twilio';
  const proveedor = proveedores[nombre];
  if (!proveedor) return errorDeHook(500, `Proveedor de SMS desconocido: ${nombre}`);

  const mensaje = `Tu código de APATAPO es ${payload.sms.otp}. No lo compartas con nadie.`;
  try {
    await proveedor(telefono, mensaje);
  } catch (e) {
    console.error('enviar-sms', nombre, e instanceof Error ? e.message : e);
    return errorDeHook(502, 'No se pudo enviar el SMS');
  }

  return json({});
});
