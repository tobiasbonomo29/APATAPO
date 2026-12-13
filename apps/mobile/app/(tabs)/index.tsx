import { textos, tokens } from '@apatapo/shared';
import { router } from 'expo-router';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useSesion } from '../../src/auth/SesionProvider';
import { useInicio } from '../../src/datos/useInicio';
import { useDesafio } from '../../src/datos/useDesafio';
import { usePremiosCerca } from '../../src/datos/usePremiosCerca';
import { AnilloPasos } from '../../src/ui/AnilloPasos';
import { BarraProgreso } from '../../src/ui/BarraProgreso';
import { BotonNotificaciones } from '../../src/ui/BotonNotificaciones';
import { ChipSaldo } from '../../src/ui/ChipSaldo';
import { Pantalla } from '../../src/ui/Pantalla';
import { RachaSemana } from '../../src/ui/RachaSemana';
import { Tarjeta } from '../../src/ui/Tarjeta';
import { Boton } from '../../src/ui/Boton';
import { TarjetaComercio } from '../../src/ui/TarjetaComercio';
import { Texto } from '../../src/ui/Texto';
import { fuente } from '../../src/ui/fuentes';

const hora = (d: Date) =>
  d.toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Santiago',
  });

export default function Inicio() {
  const { perfil } = useSesion();
  const { resumen, sincronizando, errorSync, ultimaSync, actualizar } = useInicio();
  const premiosCerca = usePremiosCerca();
  const { desafio } = useDesafio();

  if (!resumen) {
    return (
      <Pantalla centrado>
        <ActivityIndicator color={tokens.color.acento} size="large" />
        <Texto variante="secundario" style={estilos.centro}>
          {textos.inicio.sincronizando}
        </Texto>
      </Pantalla>
    );
  }

  const sinPasosEnLaSemana = resumen.racha.dias.every((d) => d.pasos === 0);

  return (
    <Pantalla
      refreshControl={
        <RefreshControl
          refreshing={sincronizando}
          onRefresh={actualizar}
          tintColor={tokens.color.acento}
        />
      }
    >
      <View style={estilos.encabezado}>
        <Texto variante="subtitulo" style={estilos.saludo}>
          {textos.inicio.saludo(resumen.nombre ?? perfil?.nombre ?? null)}
        </Texto>
        <ChipSaldo saldo={resumen.saldo} />
        <BotonNotificaciones />
      </View>

      <View style={estilos.hero}>
        <AnilloPasos pasos={resumen.hoy.pasos} meta={resumen.meta_pasos} oscuro />
        <View style={estilos.patasHoy}>
          <Texto style={estilos.patasHoyTexto} accessibilityLiveRegion="polite">
            {textos.inicio.patasHoy(resumen.hoy.patas, resumen.tope_patas)}
          </Texto>
        </View>
        <Texto variante="pequeno" style={[estilos.centro, estilos.sync]}>
          {errorSync
            ? textos.inicio.errorSync
            : ultimaSync
              ? textos.inicio.ultimaSync(hora(ultimaSync))
              : textos.inicio.sincronizando}
        </Texto>
      </View>
      {Platform.OS === 'ios' && sinPasosEnLaSemana && !sincronizando ? (
        <Texto variante="pequeno" style={estilos.centro}>
          {textos.permisosSalud.sinPasosIOS}
        </Texto>
      ) : null}

      <Tarjeta titulo={textos.inicio.racha}>
        <RachaSemana dias={resumen.racha.dias} />
        <Texto variante="pequeno">
          {textos.inicio.rachaDetalle(resumen.racha.pasos_minimos, resumen.racha.bono_patas)}
        </Texto>
      </Tarjeta>

      <Tarjeta titulo={textos.inicio.premiosCerca}>
        {premiosCerca && premiosCerca.length > 0 ? (
          premiosCerca.map((c) => (
            <TarjetaComercio
              key={c.id}
              comercio={c}
              saldo={resumen.saldo}
              onPress={() => router.push({ pathname: '/comercio/[id]', params: { id: c.id } })}
            />
          ))
        ) : (
          <Texto variante="secundario">{textos.inicio.premiosProximamente}</Texto>
        )}
        {premiosCerca && premiosCerca.length > 0 ? (
          <Boton
            variante="texto"
            titulo={textos.inicio.verMapa}
            onPress={() => router.navigate('/mapa')}
          />
        ) : null}
      </Tarjeta>

      <Tarjeta titulo={textos.inicio.desafio}>
        {desafio ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate('/desafios')}
            style={{ gap: 8 }}
          >
            <Texto>{desafio.titulo}</Texto>
            <BarraProgreso
              valor={desafio.progreso_colectivo}
              max={desafio.meta_pasos}
              etiqueta={textos.desafios.deMeta(desafio.progreso_colectivo, desafio.meta_pasos)}
            />
            <Texto variante="pequeno">
              {textos.desafios.deMeta(desafio.progreso_colectivo, desafio.meta_pasos)}
            </Texto>
          </Pressable>
        ) : (
          <Texto variante="secundario">{textos.inicio.sinDesafio}</Texto>
        )}
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.espacio.sm,
  },
  saludo: { flexShrink: 1 },
  centro: { textAlign: 'center' },
  hero: {
    backgroundColor: tokens.color.noche,
    borderRadius: tokens.radio.xl,
    paddingVertical: tokens.espacio.lg,
    paddingHorizontal: tokens.espacio.md,
    gap: tokens.espacio.md,
    alignItems: 'center',
  },
  patasHoy: {
    backgroundColor: tokens.color.primario,
    borderRadius: tokens.radio.pill,
    paddingHorizontal: tokens.espacio.md,
    paddingVertical: tokens.espacio.sm,
  },
  patasHoyTexto: { color: tokens.color.textoSobrePrimario, fontFamily: fuente.display },
  sync: { color: tokens.color.textoSobreNoche, opacity: 0.75 },
});
