import { registrarEvento } from '../../src/lib/observabilidad';
import { esquemaOnboarding, errorDeNegocio, textos, tokens, type Comuna } from '@apatapo/shared';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSesion } from '../../src/auth/SesionProvider';
import { textoDeError } from '../../src/lib/errores';
import { supabase } from '../../src/lib/supabase';
import { Boton } from '../../src/ui/Boton';
import { Campo, type RefCampo } from '../../src/ui/Campo';
import { Pantalla } from '../../src/ui/Pantalla';
import { SelectorComuna } from '../../src/ui/SelectorComuna';
import { Texto } from '../../src/ui/Texto';

type Errores = Partial<Record<'nombre' | 'fechaNacimiento' | 'comuna' | 'general', string>>;

export default function DatosPersonales() {
  const { recargarPerfil, cerrarSesion } = useSesion();
  const [nombre, setNombre] = useState('');
  const [dia, setDia] = useState('');
  const [mes, setMes] = useState('');
  const [anio, setAnio] = useState('');
  const [comuna, setComuna] = useState<Comuna | null>(null);
  const [errores, setErrores] = useState<Errores>({});
  const [cargando, setCargando] = useState(false);
  const refMes = useRef<RefCampo>(null);
  const refAnio = useRef<RefCampo>(null);

  const guardar = async () => {
    const datos = {
      nombre,
      fechaNacimiento: `${anio.padStart(4, '0')}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`,
      comuna: comuna ?? '',
    };
    const r = esquemaOnboarding.safeParse(datos);
    if (!r.success) {
      const e: Errores = {};
      for (const issue of r.error.issues) e[issue.path[0] as keyof Errores] ??= issue.message;
      setErrores(e);
      return;
    }

    setErrores({});
    setCargando(true);
    const { error } = await supabase.rpc('completar_onboarding', {
      p_nombre: r.data.nombre,
      p_fecha_nacimiento: r.data.fechaNacimiento,
      p_comuna: r.data.comuna,
    });
    setCargando(false);

    if (errorDeNegocio(error?.code) === 'menor_de_edad') {
      router.replace('/(onboarding)/menor');
      return;
    }
    if (!error) registrarEvento('registro');
    if (error) {
      setErrores({ general: textoDeError(error) });
      return;
    }
    await recargarPerfil();
  };

  return (
    <Pantalla
      pie={
        <>
          <Boton titulo={textos.general.continuar} cargando={cargando} onPress={guardar} />
          <Boton variante="texto" titulo={textos.auth.cerrarSesion} onPress={cerrarSesion} />
        </>
      }
    >
      <View style={{ gap: tokens.espacio.xs }}>
        <Texto variante="titulo">{textos.onboarding.titulo}</Texto>
        <Texto variante="secundario">{textos.onboarding.ayuda}</Texto>
      </View>
      <Campo
        etiqueta={textos.onboarding.nombre}
        value={nombre}
        onChangeText={setNombre}
        placeholder={textos.onboarding.placeholderNombre}
        autoComplete="given-name"
        textContentType="givenName"
        error={errores.nombre}
      />

      <View style={{ gap: tokens.espacio.xs }}>
        <Texto variante="secundario">{textos.onboarding.fechaNacimiento}</Texto>
        <View style={estilos.fecha}>
          <Campo
            style={estilos.campoCorto}
            value={dia}
            onChangeText={(v) => {
              setDia(v.replace(/\D/g, ''));
              if (v.length === 2) refMes.current?.focus();
            }}
            placeholder="DD"
            accessibilityLabel={textos.onboarding.dia}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Campo
            ref={refMes}
            style={estilos.campoCorto}
            value={mes}
            onChangeText={(v) => {
              setMes(v.replace(/\D/g, ''));
              if (v.length === 2) refAnio.current?.focus();
            }}
            placeholder="MM"
            accessibilityLabel={textos.onboarding.mes}
            keyboardType="number-pad"
            maxLength={2}
          />
          <Campo
            ref={refAnio}
            style={estilos.campoLargo}
            value={anio}
            onChangeText={(v) => setAnio(v.replace(/\D/g, ''))}
            placeholder="AAAA"
            accessibilityLabel={textos.onboarding.anio}
            keyboardType="number-pad"
            maxLength={4}
          />
        </View>
        {errores.fechaNacimiento ? <Texto variante="error">{errores.fechaNacimiento}</Texto> : null}
      </View>

      <SelectorComuna valor={comuna} onCambio={setComuna} error={errores.comuna} />
      {errores.general ? <Texto variante="error">{errores.general}</Texto> : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fecha: { flexDirection: 'row', gap: tokens.espacio.sm },
  campoCorto: { width: 72, textAlign: 'center' },
  campoLargo: { width: 104, textAlign: 'center' },
});
