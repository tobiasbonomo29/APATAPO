import { textos, tokens } from '@apatapo/shared';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  appleDisponible,
  googleDisponible,
  LoginCancelado,
  loginConApple,
  loginConGoogle,
} from '../../src/auth/proveedores';
import { textoDeError } from '../../src/lib/errores';
import { abrirDocumento } from '../../src/lib/legal';
import { Boton } from '../../src/ui/Boton';
import { fuente } from '../../src/ui/fuentes';
import { IlustracionBienvenida } from '../../src/ui/IlustracionBienvenida';
import { Pantalla } from '../../src/ui/Pantalla';
import { Texto } from '../../src/ui/Texto';

const slides = textos.bienvenida.slides;

export default function Bienvenida() {
  const { width } = useWindowDimensions();
  const lista = useRef<FlatList>(null);
  const [indice, setIndice] = useState(0);
  const [conApple, setConApple] = useState(false);
  const [cargando, setCargando] = useState<'apple' | 'google' | null>(null);
  const enLogin = indice >= slides.length - 1;

  useEffect(() => {
    void appleDisponible().then(setConApple);
  }, []);

  const irA = (nuevo: number) => {
    lista.current?.scrollToIndex({ index: nuevo });
    setIndice(nuevo);
  };
  const siguiente = () => irA(Math.min(indice + 1, slides.length - 1));

  const login = async (tipo: 'apple' | 'google') => {
    setCargando(tipo);
    try {
      await (tipo === 'apple' ? loginConApple() : loginConGoogle());
    } catch (e) {
      if (!(e instanceof LoginCancelado)) Alert.alert(textos.general.nombreApp, textoDeError(e));
    } finally {
      setCargando(null);
    }
  };

  return (
    <Pantalla
      pie={
        enLogin ? (
          <>
            {conApple ? (
              <Boton
                titulo={textos.auth.continuarConApple}
                cargando={cargando === 'apple'}
                onPress={() => login('apple')}
              />
            ) : null}
            {googleDisponible() ? (
              <Boton
                titulo={textos.auth.continuarConGoogle}
                variante={conApple ? 'secundario' : 'primario'}
                cargando={cargando === 'google'}
                onPress={() => login('google')}
              />
            ) : null}
            <Boton
              titulo={textos.auth.continuarConCelular}
              variante={conApple || googleDisponible() ? 'secundario' : 'primario'}
              onPress={() => router.push('/(auth)/celular')}
            />
            <Texto variante="pequeno" style={estilos.terminos}>
              {textos.bienvenida.terminosAntes}
              <Texto
                variante="pequeno"
                style={estilos.enlace}
                accessibilityRole="link"
                onPress={() => abrirDocumento('terminos')}
              >
                {textos.bienvenida.terminosEnlace}
              </Texto>
              {textos.bienvenida.terminosMedio}
              <Texto
                variante="pequeno"
                style={estilos.enlace}
                accessibilityRole="link"
                onPress={() => abrirDocumento('privacidad')}
              >
                {textos.bienvenida.privacidadEnlace}
              </Texto>
              {textos.bienvenida.terminosDespues}
            </Texto>
          </>
        ) : (
          <Boton titulo={textos.bienvenida.siguiente} onPress={siguiente} />
        )
      }
    >
      <View style={estilos.cabecera}>
        <Texto style={estilos.marca}>{textos.general.nombreApp}</Texto>
        {enLogin ? null : (
          <Pressable accessibilityRole="button" hitSlop={12} onPress={() => irA(slides.length - 1)}>
            <Texto style={estilos.omitir}>{textos.bienvenida.omitir}</Texto>
          </Pressable>
        )}
      </View>
      <FlatList
        ref={lista}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.titulo}
        onMomentumScrollEnd={(e) =>
          setIndice(Math.round(e.nativeEvent.contentOffset.x / (width - tokens.espacio.lg * 2)))
        }
        getItemLayout={(_, i) => ({
          length: width - tokens.espacio.lg * 2,
          offset: (width - tokens.espacio.lg * 2) * i,
          index: i,
        })}
        renderItem={({ item, index }) => (
          <View style={[estilos.slide, { width: width - tokens.espacio.lg * 2 }]}>
            <IlustracionBienvenida indice={index} />
            <Texto variante="titulo" style={estilos.tituloSlide}>
              {item.titulo}
            </Texto>
            <Texto variante="secundario" style={estilos.textoSlide}>
              {item.texto}
            </Texto>
          </View>
        )}
      />
      <View
        style={estilos.puntos}
        accessibilityLabel={textos.bienvenida.paso(indice + 1, slides.length)}
      >
        {slides.map((s, i) => (
          <View key={s.titulo} style={[estilos.punto, i === indice && estilos.puntoActivo]} />
        ))}
      </View>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: tokens.tactilMinimo,
  },
  marca: { fontFamily: fuente.display, fontSize: 22, letterSpacing: 1, color: tokens.color.noche },
  omitir: { fontFamily: fuente.semi, color: tokens.color.textoSecundario },
  slide: { gap: tokens.espacio.md, paddingTop: tokens.espacio.sm },
  tituloSlide: { marginTop: tokens.espacio.sm },
  textoSlide: { fontSize: 18, lineHeight: 26 },
  puntos: { flexDirection: 'row', justifyContent: 'center', gap: tokens.espacio.sm },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: tokens.color.borde },
  puntoActivo: { backgroundColor: tokens.color.noche, width: 24 },
  terminos: { textAlign: 'center' },
  enlace: { color: tokens.color.acento, textDecorationLine: 'underline' },
});
