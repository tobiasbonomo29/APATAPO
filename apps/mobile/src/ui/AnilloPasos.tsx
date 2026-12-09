import { textos, tokens } from '@apatapo/shared';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Texto } from './Texto';

const TAMANO = 220;
const GROSOR = 18;
/** Pista del anillo sobre fondo noche (crema al 14 %). */
const PISTA_OSCURA = 'rgba(250, 247, 240, 0.14)';

/** Anillo de pasos del día. `oscuro` lo adapta al bloque azul noche de Inicio. */
export function AnilloPasos({
  pasos,
  meta,
  oscuro = false,
}: {
  pasos: number;
  meta: number;
  oscuro?: boolean;
}) {
  const colorTexto = oscuro ? tokens.color.textoSobreNoche : tokens.color.texto;
  const radio = (TAMANO - GROSOR) / 2;
  const circunferencia = 2 * Math.PI * radio;
  const progreso = meta > 0 ? Math.min(pasos / meta, 1) : 0;

  return (
    <View
      style={estilos.contenedor}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${textos.general.pasos(pasos)} hoy. ${textos.inicio.meta(meta)}`}
      accessibilityValue={{ min: 0, max: meta, now: Math.min(pasos, meta) }}
    >
      <Svg width={TAMANO} height={TAMANO}>
        <Circle
          cx={TAMANO / 2}
          cy={TAMANO / 2}
          r={radio}
          stroke={oscuro ? PISTA_OSCURA : tokens.color.superficie}
          strokeWidth={GROSOR}
          fill="none"
        />
        <Circle
          cx={TAMANO / 2}
          cy={TAMANO / 2}
          r={radio}
          stroke={tokens.color.primario}
          strokeWidth={GROSOR}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circunferencia} ${circunferencia}`}
          strokeDashoffset={circunferencia * (1 - progreso)}
          transform={`rotate(-90 ${TAMANO / 2} ${TAMANO / 2})`}
        />
      </Svg>
      <View style={estilos.centro} importantForAccessibility="no-hide-descendants">
        <Texto variante="titulo" style={[estilos.cifra, { color: colorTexto }]}>
          {pasos.toLocaleString('es-CL')}
        </Texto>
        <Texto style={{ color: colorTexto }}>{textos.inicio.pasosHoy}</Texto>
        <Texto variante="pequeno" style={oscuro ? estilos.metaOscura : undefined}>
          {textos.inicio.meta(meta)}
        </Texto>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { alignSelf: 'center', width: TAMANO, height: TAMANO },
  centro: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  cifra: { fontSize: tokens.tipografia.cifra, lineHeight: 50 },
  metaOscura: { color: tokens.color.primario },
});
