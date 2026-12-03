export function json(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Formato de error que espera Supabase Auth de los hooks HTTP. */
export function errorDeHook(status: number, mensaje: string): Response {
  return json({ error: { http_code: status, message: mensaje } }, status);
}
