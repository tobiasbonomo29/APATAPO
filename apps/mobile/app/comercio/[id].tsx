import { errorDeNegocio, fechaChile, textos, tokens, urlFotoComercio } from '@apatapo/shared';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, RefreshControl, StyleSheet, View } from 'react-native';
import { abrirCodigo } from '../../src/canje/abrirCodigo';
import { codigoActivo, fichaComercio, generarCodigo } from '../../src/datos/comercios';
import type { DiaSemana, FichaComercio, PremioFicha } from '../../src/datos/tipos';
import { entorno } from '../../src/lib/entorno';
import { textoDeError } from '../../src/lib/errores';
import { haptica } from '../../src/lib/haptica';
import { Boton } from '../../src/ui/Boton';
import { estiloCategoria, IconoCategoria } from '../../src/ui/IconoCategoria';
import { Pantalla } from '../../src/ui/Pantalla';
import { Tarjeta } from '../../src/ui/Tarjeta';
import { Texto } from '../../src/ui/Texto';
import { fuente } from '../../src/ui/fuentes';

const DIAS: DiaSemana[] = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

/** Día de la semana de hoy en Chile, para destacarlo en el horario. */
function diaDeHoy(): DiaSemana {
  const [a, m, d] = fechaChile(new Date()).split('-').map(Number) as [number, number, number];
  return DIAS[(new Date(Date.UTC(a, m - 1, d)).getUTCDay() + 6) % 7]!;
}

function Premio({
  premio,
  canjeando,
  onCanjear,
}: {
  premio: PremioFicha;
  canjeando: boolean;
  onCanjear: () => void;
}) {
  const motivo = premio.motivo_no_canjeable;
  const sinCupo = motivo === 'sin_cupo';
  return (
    <View style={[estilos.premio, sinCupo && estilos.premioSinCupo]}>
      <View style={estilos.premioEncabezado}>
        <Texto variante="subtitulo" style={estilos.premioTitulo}>
          {premio.titulo}
        </Texto>
        <Texto style={estilos.precio}>{textos.general.patas(premio.precio_patas)}</Texto>
      </View>
      {premio.descripcion ? <Texto variante="secundario">{premio.descripcion}</Texto> : null}
      <Texto variante="pequeno">
        {sinCupo ? textos.ficha.sinCupo : textos.ficha.quedan(premio.cupo_restante)}
      </Texto>
      {motivo === 'celular_no_verificado' ? (
        <Boton
          variante="secundario"
          titulo={textos.ficha.verificarCelular}
          onPress={() => router.push('/verificar-celular')}
        />
      ) : (
        <Boton
          titulo={motivo ? (textos.motivos[motivo] ?? textos.ficha.canjear) : textos.ficha.canjear}
          disabled={Boolean(motivo)}
          cargando={canjeando}
          accessibilityHint={motivo ? textos.motivos[motivo] : undefined}
          onPress={onCanjear}
        />
      )}
    </View>
  );
}

export default function Ficha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ficha, setFicha] = useState<FichaComercio | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [canjeando, setCanjeando] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setFicha(await fichaComercio(id));
      setError(null);
    } catch (e) {
      setError(textoDeError(e));
    } finally {
      setCargando(false);
    }
  }, [id]);

  // Se recarga al volver (por ejemplo, después de un canje o de verificar el celular).
  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  const verCodigoActivo = async () => {
    try {
      const activo = await codigoActivo();
      // Si venció entretanto, ya se puede canjear: se recarga la ficha.
      if (activo) abrirCodigo(activo.codigo, activo.premioId);
      else void cargar();
    } catch (e) {
      Alert.alert(textos.general.nombreApp, textoDeError(e));
    }
  };

  const canjear = async (premio: PremioFicha) => {
    setCanjeando(premio.id);
    try {
      const c = await generarCodigo(premio.id);
      haptica.firme();
      abrirCodigo(c, premio.id);
    } catch (e) {
      if (errorDeNegocio((e as { code?: string }).code) === 'canje_en_curso') {
        // La persona salió del código sin cancelarlo: se le ofrece volver a él.
        Alert.alert(textos.general.nombreApp, textoDeError(e), [
          { text: textos.general.volver, style: 'cancel' },
          { text: textos.canje.verCodigoActivo, onPress: () => void verCodigoActivo() },
        ]);
      } else {
        Alert.alert(textos.general.nombreApp, textoDeError(e));
        void cargar();
      }
    } finally {
      setCanjeando(null);
    }
  };

  if (!ficha) {
    return (
      <Pantalla centrado>
        <Stack.Screen options={{ title: '' }} />
        {error ? (
          <>
            <Texto variante="error">{error}</Texto>
            <Boton titulo={textos.general.reintentar} onPress={cargar} />
          </>
        ) : (
          <ActivityIndicator color={tokens.color.acento} size="large" />
        )}
      </Pantalla>
    );
  }

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} />}>
      <Stack.Screen options={{ title: ficha.nombre }} />
      {ficha.fotos[0] ? (
        <Image
          source={{ uri: urlFotoComercio(entorno.supabaseUrl, ficha.fotos[0]) }}
          style={estilos.foto}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View
          style={[
            estilos.foto,
            estilos.fotoVacia,
            { backgroundColor: estiloCategoria[ficha.categoria]?.fondo },
          ]}
        >
          <IconoCategoria categoria={ficha.categoria} tamano={96} />
        </View>
      )}

      <View style={{ gap: tokens.espacio.xs }}>
        <Texto variante="titulo">{ficha.nombre}</Texto>
        <Texto variante="secundario">
          {ficha.direccion}, {ficha.comuna}
        </Texto>
        <Texto style={{ color: ficha.abierto ? tokens.color.exito : tokens.color.error }}>
          {ficha.abierto ? textos.mapa.abierto : textos.mapa.cerrado}
        </Texto>
      </View>

      <Tarjeta>
        <Texto variante="pequeno">{textos.ficha.reglaFrecuencia(ficha.frecuencia_dias)}</Texto>
        <Texto variante="pequeno">{textos.ficha.tuSaldo(ficha.saldo)}</Texto>
      </Tarjeta>

      <Texto variante="subtitulo">{textos.ficha.premios}</Texto>
      {ficha.premios.length === 0 ? (
        <Texto variante="secundario">{textos.ficha.sinPremios}</Texto>
      ) : (
        ficha.premios.map((p) => (
          <Premio
            key={p.id}
            premio={p}
            canjeando={canjeando === p.id}
            onCanjear={() => canjear(p)}
          />
        ))
      )}

      <Tarjeta titulo={textos.ficha.horario}>
        {DIAS.map((d) => {
          const tramos = ficha.horario[d] ?? [];
          const hoy = d === diaDeHoy();
          return (
            <View key={d} style={[estilos.filaHorario, hoy && estilos.filaHoy]}>
              <Texto variante="secundario" style={hoy && estilos.textoHoy}>
                {textos.ficha.dias[d]}
              </Texto>
              <Texto style={hoy && estilos.textoHoy}>
                {tramos.length
                  ? tramos.map((t) => `${t.abre}–${t.cierra}`).join(', ')
                  : textos.ficha.cerradoTodoElDia}
              </Texto>
            </View>
          );
        })}
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  foto: { width: '100%', aspectRatio: 16 / 9, borderRadius: tokens.radio.lg },
  fotoVacia: { alignItems: 'center', justifyContent: 'center' },
  premio: {
    borderWidth: 1,
    borderColor: tokens.color.borde,
    borderRadius: tokens.radio.lg,
    padding: tokens.espacio.md,
    gap: tokens.espacio.sm,
  },
  premioSinCupo: { backgroundColor: tokens.color.superficie },
  premioEncabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: tokens.espacio.sm,
  },
  premioTitulo: { flex: 1 },
  precio: { color: tokens.color.acento, fontFamily: fuente.display },
  filaHorario: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 32,
    paddingHorizontal: tokens.espacio.sm,
    marginHorizontal: -tokens.espacio.sm,
    borderRadius: tokens.radio.sm,
  },
  filaHoy: { backgroundColor: tokens.color.primarioSuave },
  textoHoy: { fontFamily: fuente.negrita, color: tokens.color.texto },
});
