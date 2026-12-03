export type EnviarMensaje = (telefonoE164: string, mensaje: string) => Promise<void>;

function requerida(nombre: string): string {
  const valor = Deno.env.get(nombre);
  if (!valor) throw new Error(`Falta la variable ${nombre}`);
  return valor;
}

const twilio: EnviarMensaje = async (telefono, mensaje) => {
  const sid = requerida('TWILIO_ACCOUNT_SID');
  const token = requerida('TWILIO_AUTH_TOKEN');
  const servicio = requerida('TWILIO_MESSAGING_SERVICE_SID');

  const respuesta = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${sid}:${token}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: telefono, MessagingServiceSid: servicio, Body: mensaje }),
  });

  if (!respuesta.ok) {
    throw new Error(`Twilio respondió ${respuesta.status}: ${await respuesta.text()}`);
  }
};

/**
 * Proveedores disponibles. Para WhatsApp (Telvoice o Infovip) se agrega una función con la
 * misma firma y se elige con SMS_PROVEEDOR, sin cambios en la app.
 */
export const proveedores: Record<string, EnviarMensaje> = { twilio };
