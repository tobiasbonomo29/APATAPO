import { textos, tokens } from '@apatapo/shared';
import { ActivityIndicator, RefreshControl, StyleSheet, View } from 'react-native';
import { useDesafio } from '../../src/datos/useDesafio';
import { fechaCorta } from '../../src/lib/formato';
import { BarraProgreso } from '../../src/ui/BarraProgreso';
import { Pantalla } from '../../src/ui/Pantalla';
import { Tarjeta } from '../../src/ui/Tarjeta';
import { Texto } from '../../src/ui/Texto';
import { fuente } from '../../src/ui/fuentes';

export default function Desafios() {
  const { desafio, ultimo, cargando, cargar } = useDesafio();
  const refresco = <RefreshControl refreshing={cargando} onRefresh={cargar} />;

  if (desafio === undefined) {
    return (
      <Pantalla centrado>
        <ActivityIndicator color={tokens.color.acento} size="large" />
      </Pantalla>
    );
  }

  const ganado = ultimo?.premio_ganado ? (
    <Tarjeta>
      <Texto>{textos.desafios.ultimoGanado(ultimo.titulo, ultimo.premio)}</Texto>
    </Tarjeta>
  ) : null;

  if (!desafio) {
    return (
      <Pantalla centrado refreshControl={refresco}>
        <Texto variante="titulo">{textos.desafios.tab}</Texto>
        {ganado}
        <Texto variante="secundario">{textos.desafios.vacio}</Texto>
      </Pantalla>
    );
  }

  const faltan = Math.max(desafio.aporte_minimo - desafio.aporte_propio, 0);
  const comunas = desafio.ranking_comunas;
  const maxComuna = comunas[0]?.pasos ?? 0;

  return (
    <Pantalla refreshControl={refresco}>
      <Texto variante="pequeno">{textos.desafios.presentadoPor(desafio.marca)}</Texto>
      <Texto variante="titulo">{desafio.titulo}</Texto>
      {desafio.descripcion ? <Texto variante="secundario">{desafio.descripcion}</Texto> : null}
      <Texto variante="pequeno">{textos.desafios.hasta(fechaCorta(desafio.fin))}</Texto>
      {ganado}

      <Tarjeta titulo={textos.desafios.progresoColectivo}>
        <BarraProgreso
          valor={desafio.progreso_colectivo}
          max={desafio.meta_pasos}
          etiqueta={textos.desafios.deMeta(desafio.progreso_colectivo, desafio.meta_pasos)}
        />
        <Texto>{textos.desafios.deMeta(desafio.progreso_colectivo, desafio.meta_pasos)}</Texto>
      </Tarjeta>

      <Tarjeta titulo={textos.desafios.tuAporte}>
        <BarraProgreso
          valor={desafio.aporte_propio}
          max={desafio.aporte_minimo}
          etiqueta={textos.desafios.deMeta(desafio.aporte_propio, desafio.aporte_minimo)}
        />
        <Texto>{textos.general.pasos(desafio.aporte_propio)}</Texto>
        <Texto variante="secundario" accessibilityLiveRegion="polite">
          {faltan === 0 ? textos.desafios.cumpleMinimo : textos.desafios.faltan(faltan)}
        </Texto>
      </Tarjeta>

      <Tarjeta titulo={textos.desafios.premio}>
        <Texto>{desafio.premio}</Texto>
        <Texto variante="pequeno">
          {textos.desafios.condicion(desafio.aporte_minimo, desafio.requiere_meta)}
        </Texto>
      </Tarjeta>

      {comunas.length > 0 ? (
        <Tarjeta titulo={textos.desafios.ranking}>
          {comunas.map((c, i) => (
            <View key={c.comuna} style={estilos.comuna} accessible>
              <Texto style={estilos.posicion}>{i + 1}</Texto>
              <View style={{ flex: 1, gap: 4 }}>
                <Texto>{c.comuna}</Texto>
                <BarraProgreso
                  valor={c.pasos}
                  max={maxComuna}
                  etiqueta={textos.general.pasos(c.pasos)}
                />
              </View>
            </View>
          ))}
        </Tarjeta>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  comuna: { flexDirection: 'row', alignItems: 'center', gap: tokens.espacio.sm, minHeight: 44 },
  posicion: { width: 24, fontFamily: fuente.display, color: tokens.color.acento },
});
