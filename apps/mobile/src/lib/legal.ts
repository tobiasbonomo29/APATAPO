import { rutasLegales } from '@apatapo/shared';
import * as WebBrowser from 'expo-web-browser';
import { entorno } from './entorno';

export type DocumentoDelSitio = keyof typeof rutasLegales;

/** Abre una página legal o de ayuda del sitio en el navegador dentro de la app. */
export async function abrirDocumento(documento: DocumentoDelSitio): Promise<void> {
  await WebBrowser.openBrowserAsync(`${entorno.sitioUrl}${rutasLegales[documento]}`);
}
