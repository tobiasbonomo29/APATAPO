import { textos, tokens } from '@apatapo/shared';
import { StyleSheet, View } from 'react-native';
import { Texto } from './Texto';

const DIAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

type Dia = { fecha: string; pasos: number; cumple: boolean };

export function RachaSemana({ dias }: { dias: Dia[] }) {
  return (
    <View style={estilos.fila}>
      {dias.map((d) => {
        const [a, m, dd] = d.fecha.split('-').map(Number) as [number, number, number];
        const letra = DIAS[new Date(Date.UTC(a, m - 1, dd)).getUTCDay()]!;
        return (
          <View
            key={d.fecha}
            style={estilos.dia}
            accessible
            accessibilityLabel={`${d.fecha}: ${textos.general.pasos(d.pasos)}${d.cumple ? ', cumplido' : ''}`}
          >
            <View style={[estilos.punto, d.cumple && estilos.cumplido]} />
            <Texto variante="pequeno">{letra}</Texto>
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
  dia: { alignItems: 'center', gap: tokens.espacio.xs, minWidth: 32 },
  punto: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: tokens.color.borde,
    backgroundColor: tokens.color.tarjeta,
  },
  cumplido: { backgroundColor: tokens.color.primario, borderColor: tokens.color.noche },
});
