import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';

/**
 * Tipografías de marca (ver tokens.fuente). En nativo, una fuente cargada no responde a
 * `fontWeight`: cada peso es una familia distinta, así que los estilos usan estas claves.
 */
export const fuente = {
  /** Plus Jakarta Sans 800: títulos grandes, cifras y saldo. */
  display: 'PlusJakartaSans_800ExtraBold',
  /** Plus Jakarta Sans 700: subtítulos. */
  tituloMedio: 'PlusJakartaSans_700Bold',
  /** Inter: cuerpo e interfaz. */
  regular: 'Inter_400Regular',
  medio: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  negrita: 'Inter_700Bold',
} as const;

/** Archivos a cargar con useFonts antes de ocultar la pantalla de carga. */
export const archivosDeFuentes = {
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
};
