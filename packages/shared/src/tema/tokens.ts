/**
 * Tokens de diseño PROVISORIOS, hasta que el cliente entregue logo y paleta (antes del
 * 15 de diciembre). Para reemplazarlos se cambian solo los valores de este archivo; app y
 * web los consumen desde acá. Los pares texto/fondo se testean a contraste 4.5:1.
 */
export const tokens = {
  color: {
    primario: '#1B6B4A',
    textoSobrePrimario: '#FFFFFF',
    fondo: '#FFFFFF',
    superficie: '#F3F5F4',
    texto: '#14201B',
    textoSecundario: '#4F5E57',
    error: '#B42318',
    exito: '#1B6B4A',
    borde: '#D0D7D3',
  },
  espacio: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radio: { sm: 6, md: 12, lg: 20, pill: 999 },
  tipografia: { pequena: 13, cuerpo: 16, subtitulo: 20, titulo: 28 },
  /** Tamaño mínimo de objetivos táctiles (accesibilidad). */
  tactilMinimo: 44,
} as const;

/** Pares texto/fondo que deben cumplir contraste 4.5:1. */
export const paresDeContraste: ReadonlyArray<readonly [texto: string, fondo: string]> = [
  [tokens.color.texto, tokens.color.fondo],
  [tokens.color.texto, tokens.color.superficie],
  [tokens.color.textoSecundario, tokens.color.fondo],
  [tokens.color.textoSecundario, tokens.color.superficie],
  [tokens.color.textoSobrePrimario, tokens.color.primario],
  [tokens.color.primario, tokens.color.fondo],
  [tokens.color.error, tokens.color.fondo],
];
