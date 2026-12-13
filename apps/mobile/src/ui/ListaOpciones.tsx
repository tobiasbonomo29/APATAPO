import Ionicons from '@expo/vector-icons/Ionicons';
import { tokens } from '@apatapo/shared';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Texto } from './Texto';
import { fuente } from './fuentes';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];

export type Opcion = {
  etiqueta: string;
  icono: NombreIcono;
  onPress: () => void;
  /** Texto a la derecha (estado o valor). */
  detalle?: string;
  peligro?: boolean;
  cargando?: boolean;
  /** Abre algo fuera de la app (navegador o ajustes): cambia el ícono final. */
  externo?: boolean;
};

/** Lista agrupada de opciones, al estilo de los ajustes del sistema. */
export function ListaOpciones({ titulo, opciones }: { titulo?: string; opciones: Opcion[] }) {
  return (
    <View style={estilos.seccion}>
      {titulo ? (
        <Texto variante="pequeno" style={estilos.titulo} accessibilityRole="header">
          {titulo.toUpperCase()}
        </Texto>
      ) : null}
      <View style={estilos.grupo}>
        {opciones.map((o, i) => {
          const color = o.peligro ? tokens.color.error : tokens.color.texto;
          return (
            <Pressable
              key={o.etiqueta}
              accessibilityRole={o.externo ? 'link' : 'button'}
              accessibilityLabel={o.detalle ? `${o.etiqueta}, ${o.detalle}` : o.etiqueta}
              accessibilityState={{ busy: Boolean(o.cargando) }}
              disabled={o.cargando}
              onPress={o.onPress}
              style={({ pressed }) => [
                estilos.fila,
                i > 0 && estilos.separador,
                pressed && { backgroundColor: tokens.color.superficie },
              ]}
            >
              <View
                style={[estilos.icono, o.peligro && { backgroundColor: tokens.color.errorSuave }]}
              >
                <Ionicons
                  name={o.icono}
                  size={18}
                  color={o.peligro ? tokens.color.error : tokens.color.noche}
                />
              </View>
              <Texto style={[estilos.etiqueta, { color }]}>{o.etiqueta}</Texto>
              {o.detalle ? <Texto variante="secundario">{o.detalle}</Texto> : null}
              {o.cargando ? (
                <ActivityIndicator color={tokens.color.acento} />
              ) : o.peligro ? null : (
                <Ionicons
                  name={o.externo ? 'open-outline' : 'chevron-forward'}
                  size={18}
                  color={tokens.color.textoSecundario}
                />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: { gap: tokens.espacio.sm },
  titulo: { fontFamily: fuente.semi, letterSpacing: 0.6, marginLeft: tokens.espacio.xs },
  grupo: {
    backgroundColor: tokens.color.tarjeta,
    borderRadius: tokens.radio.lg,
    borderWidth: 1,
    borderColor: tokens.color.borde,
    overflow: 'hidden',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.espacio.md,
    minHeight: 56,
    paddingHorizontal: tokens.espacio.md,
  },
  separador: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tokens.color.borde },
  icono: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: tokens.color.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiqueta: { flex: 1, fontFamily: fuente.medio },
});
