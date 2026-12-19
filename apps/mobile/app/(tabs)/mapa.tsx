import { textos, tokens } from '@apatapo/shared';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSesion } from '../../src/auth/SesionProvider';
import { comerciosCercanos, comerciosPorComuna } from '../../src/datos/comercios';
import type { Categoria, ComercioResumen } from '../../src/datos/tipos';
import { useUbicacion } from '../../src/ubicacion/useUbicacion';
import { Boton } from '../../src/ui/Boton';
import { Campo } from '../../src/ui/Campo';
import { Filtros } from '../../src/ui/Filtros';
import { TarjetaComercio } from '../../src/ui/TarjetaComercio';
import { Texto } from '../../src/ui/Texto';
import { fuente } from '../../src/ui/fuentes';

// Android siempre usa Google Maps; iOS solo si el build tiene clave (si no, Apple Maps).
const proveedor =
  Platform.OS === 'android' || Constants.expoConfig?.extra?.googleMapsIos
    ? PROVIDER_GOOGLE
    : undefined;

// Google Maps en Android se cae sin clave ("API key not found"). Sin clave, la pestaña
// muestra la lista de locales (ordenada por distancia si hay ubicación) en vez del mapa.
const hayMapa =
  Platform.OS !== 'android' || Boolean(Constants.expoConfig?.extra?.googleMapsAndroid);

const sinTildes = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const abrirFicha = (id: string) => router.push({ pathname: '/comercio/[id]', params: { id } });

export default function Mapa() {
  const { perfil } = useSesion();
  const { permiso, posicion, sinPosicion, solicitar } = useUbicacion({ preguntar: true });
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [comercios, setComercios] = useState<ComercioResumen[] | null>(null);
  const [seleccionado, setSeleccionado] = useState<ComercioResumen | null>(null);

  const conMapa = permiso === 'concedido' && posicion !== null;
  const zona = posicion ? `${posicion.lat.toFixed(3)},${posicion.lng.toFixed(3)}` : null;

  useEffect(() => {
    let vigente = true;
    const cargar = async () => {
      if (conMapa) return comerciosCercanos(posicion.lat, posicion.lng, categoria);
      if ((permiso === 'denegado' || sinPosicion) && perfil?.comuna)
        return comerciosPorComuna(perfil.comuna, categoria);
      return null;
    };
    cargar()
      .then((r) => vigente && r && setComercios(r))
      .catch(() => vigente && setComercios([]));
    return () => {
      vigente = false;
    };
    // posicion cambia de objeto en cada lectura: se recarga solo si se movió ~100 m.
  }, [conMapa, permiso, sinPosicion, perfil?.comuna, categoria, zona]);

  const visibles = useMemo(
    () => (comercios ?? []).filter((c) => sinTildes(c.nombre).includes(sinTildes(busqueda))),
    [comercios, busqueda],
  );

  const encabezado = (
    <View style={estilos.encabezado}>
      <Campo
        value={busqueda}
        onChangeText={setBusqueda}
        placeholder={textos.mapa.buscar}
        returnKeyType="search"
        accessibilityLabel={textos.mapa.buscar}
      />
      <Filtros valor={categoria} onCambio={setCategoria} />
    </View>
  );

  if (comercios === null) {
    return (
      <SafeAreaView style={estilos.centro}>
        <ActivityIndicator color={tokens.color.acento} size="large" />
      </SafeAreaView>
    );
  }

  if (!conMapa || !hayMapa) {
    return (
      <SafeAreaView style={estilos.area} edges={['top']}>
        <FlatList
          contentContainerStyle={estilos.lista}
          data={visibles}
          keyExtractor={(c) => c.id}
          ListHeaderComponent={
            <View style={{ gap: tokens.espacio.sm }}>
              {encabezado}
              {conMapa ? null : (
                <>
                  <Texto variante="secundario">{textos.mapa.sinUbicacion}</Texto>
                  <Boton
                    variante="secundario"
                    titulo={textos.mapa.activarUbicacion}
                    onPress={solicitar}
                  />
                </>
              )}
              {!conMapa && perfil?.comuna ? (
                <Texto variante="subtitulo">{textos.mapa.enComuna(perfil.comuna)}</Texto>
              ) : null}
            </View>
          }
          ListEmptyComponent={<Texto variante="secundario">{textos.mapa.sinResultados}</Texto>}
          renderItem={({ item }) => (
            <TarjetaComercio comercio={item} onPress={() => abrirFicha(item.id)} />
          )}
        />
      </SafeAreaView>
    );
  }

  return (
    <View style={estilos.area}>
      <MapView
        style={StyleSheet.absoluteFill}
        provider={proveedor}
        showsUserLocation
        initialRegion={{
          latitude: posicion.lat,
          longitude: posicion.lng,
          latitudeDelta: 0.03,
          longitudeDelta: 0.03,
        }}
        onPress={() => setSeleccionado(null)}
      >
        {visibles.map((c) => (
          <Marker
            key={c.id}
            coordinate={{ latitude: c.lat, longitude: c.lng }}
            onPress={(e) => {
              e.stopPropagation();
              setSeleccionado(c);
            }}
            accessibilityLabel={c.nombre}
            tracksViewChanges={false}
          >
            <View style={[estilos.pin, !c.abierto && estilos.pinCerrado]}>
              <Texto style={estilos.pinTexto}>{c.precio_desde ?? '–'}</Texto>
            </View>
          </Marker>
        ))}
      </MapView>
      <SafeAreaView style={estilos.superior} edges={['top']} pointerEvents="box-none">
        {encabezado}
        {visibles.length === 0 ? (
          <View style={estilos.aviso}>
            <Texto variante="secundario">{textos.mapa.sinResultados}</Texto>
          </View>
        ) : null}
      </SafeAreaView>
      {seleccionado ? (
        <View style={estilos.inferior}>
          <TarjetaComercio comercio={seleccionado} onPress={() => abrirFicha(seleccionado.id)} />
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  area: { flex: 1, backgroundColor: tokens.color.fondo },
  centro: { flex: 1, justifyContent: 'center', backgroundColor: tokens.color.fondo },
  lista: { padding: tokens.espacio.lg, gap: tokens.espacio.sm },
  encabezado: { gap: tokens.espacio.xs },
  superior: { position: 'absolute', top: 0, left: tokens.espacio.md, right: tokens.espacio.md },
  inferior: {
    position: 'absolute',
    bottom: tokens.espacio.md,
    left: tokens.espacio.md,
    right: tokens.espacio.md,
  },
  aviso: {
    backgroundColor: tokens.color.fondo,
    borderRadius: tokens.radio.md,
    padding: tokens.espacio.sm,
  },
  pin: {
    backgroundColor: tokens.color.primario,
    borderRadius: tokens.radio.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minWidth: 36,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: tokens.color.fondo,
  },
  pinCerrado: { backgroundColor: tokens.color.textoSecundario },
  pinTexto: {
    color: tokens.color.textoSobrePrimario,
    fontFamily: fuente.negrita,
    fontSize: tokens.tipografia.pequena,
  },
});
