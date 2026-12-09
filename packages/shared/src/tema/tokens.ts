/**
 * Tokens de diseño de APATAPO. Paleta y tipografías tomadas de la demo de marca
 * (apatapo-web.vercel.app): lima sobre azul noche, fondo crema. App y web los consumen
 * desde acá; para ajustar la marca se cambian solo los valores de este archivo.
 *
 * Regla de uso del lima (`primario`): es un color de RELLENO (botones, chips, anillo,
 * insignias) con texto `textoSobrePrimario` encima. Nunca va como texto o ícono sobre
 * fondo claro: para eso está `acento` (verde oscuro de la misma familia).
 * Los pares texto/fondo se testean a contraste 4.5:1.
 */
export const tokens = {
  color: {
    /** Lima de marca. Solo relleno. */
    primario: '#C6F432',
    textoSobrePrimario: '#0F1B2D',
    /** Lima muy claro para fondos de avisos y estados "logrado". */
    primarioSuave: '#EEFBC4',
    /** Verde oscuro para texto, links, íconos y bordes de acción sobre fondo claro. */
    acento: '#2E6B00',
    /** Azul noche: texto principal y superficies oscuras (hero, tarjeta de saldo). */
    noche: '#0F1B2D',
    textoSobreNoche: '#FAF7F0',
    /** Fondo crema de pantallas y páginas. */
    fondo: '#FAF7F0',
    /** Tarjetas y campos sobre el fondo crema. */
    tarjeta: '#FFFFFF',
    /** Superficie atenuada (secciones, filas alternas, celdas vacías). */
    superficie: '#EFEADF',
    texto: '#0F1B2D',
    textoSecundario: '#5B6472',
    borde: '#E2DCCF',
    error: '#C2370F',
    errorSuave: '#FFE6DC',
    exito: '#2E6B00',
    /** Naranja de alerta (decorativo: insignias y "vence pronto"). Solo relleno. */
    alerta: '#FF6B3D',
    /** Dorado de bonos y racha. Solo relleno, con texto `noche`. */
    dorado: '#F5A524',
  },
  fuente: {
    /** Títulos, cifras y marca. */
    titulo: 'Plus Jakarta Sans',
    /** Cuerpo e interfaz. */
    cuerpo: 'Inter',
  },
  espacio: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 },
  radio: { sm: 8, md: 14, lg: 22, xl: 32, pill: 999 },
  tipografia: { pequena: 13, cuerpo: 16, subtitulo: 20, titulo: 28, cifra: 44 },
  /** Tamaño mínimo de objetivos táctiles (accesibilidad). */
  tactilMinimo: 44,
} as const;

const c = tokens.color;

/** Pares texto/fondo que deben cumplir contraste 4.5:1. */
export const paresDeContraste: ReadonlyArray<readonly [texto: string, fondo: string]> = [
  [c.texto, c.fondo],
  [c.texto, c.tarjeta],
  [c.texto, c.superficie],
  [c.texto, c.primarioSuave],
  [c.textoSecundario, c.fondo],
  [c.textoSecundario, c.tarjeta],
  [c.textoSecundario, c.superficie],
  [c.textoSobrePrimario, c.primario],
  [c.textoSobreNoche, c.noche],
  [c.primario, c.noche],
  [c.acento, c.fondo],
  [c.acento, c.tarjeta],
  [c.acento, c.primarioSuave],
  [c.error, c.fondo],
  [c.error, c.tarjeta],
  [c.error, c.errorSuave],
  [c.noche, c.dorado],
  [c.noche, c.alerta],
];
