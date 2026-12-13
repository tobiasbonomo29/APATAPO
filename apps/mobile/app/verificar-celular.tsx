import { normalizarCelular, textos } from '@apatapo/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { useSesion } from '../src/auth/SesionProvider';
import { supabase } from '../src/lib/supabase';
import { textoDeError } from '../src/lib/errores';
import { Boton } from '../src/ui/Boton';
import { IconoDestacado } from '../src/ui/IconoDestacado';
import { Campo } from '../src/ui/Campo';
import { Pantalla } from '../src/ui/Pantalla';
import { Texto } from '../src/ui/Texto';

/**
 * Verificación del celular una sola vez, antes del primer canje, para quienes entraron con
 * Apple o Google. Supabase envía el OTP (phone_change); al confirmarlo, el trigger
 * sincronizar_celular_de_auth marca el perfil como verificado.
 */
export default function VerificarCelular() {
  const { recargarPerfil } = useSesion();
  const [paso, setPaso] = useState<'celular' | 'codigo'>('celular');
  const [entrada, setEntrada] = useState('');
  const [celular, setCelular] = useState('');
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const enviar = async () => {
    const normalizado = normalizarCelular(entrada);
    if (!normalizado) {
      setError(textos.auth.celularInvalido);
      return;
    }
    setError(null);
    setCargando(true);
    const { error: e } = await supabase.auth.updateUser({ phone: normalizado });
    setCargando(false);
    if (e) {
      setError(e.status === 429 ? textos.auth.demasiadosIntentos : textoDeError(e));
      return;
    }
    setCelular(normalizado);
    setPaso('codigo');
  };

  const verificar = async () => {
    setError(null);
    setCargando(true);
    const { error: e } = await supabase.auth.verifyOtp({
      phone: celular,
      token: codigo,
      type: 'phone_change',
    });
    if (e) {
      setCargando(false);
      setError(textos.auth.codigoInvalido);
      return;
    }
    await recargarPerfil();
    setCargando(false);
    router.back();
  };

  if (paso === 'codigo') {
    return (
      <Pantalla
        pie={
          <Boton
            titulo={textos.auth.verificar}
            cargando={cargando}
            disabled={codigo.length !== 6}
            onPress={verificar}
          />
        }
      >
        <Texto variante="titulo">{textos.auth.ingresaCodigo}</Texto>
        <Texto variante="secundario">{textos.auth.codigoEnviadoA(celular)}</Texto>
        <Campo
          value={codigo}
          onChangeText={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          autoFocus
          error={error}
          accessibilityLabel={textos.auth.ingresaCodigo}
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      pie={<Boton titulo={textos.auth.enviarCodigo} cargando={cargando} onPress={enviar} />}
    >
      <IconoDestacado icono="phone-portrait-outline" />
      <Texto variante="titulo">{textos.verificarCelular.titulo}</Texto>
      <Texto variante="secundario">{textos.verificarCelular.explicacion}</Texto>
      <Campo
        etiqueta="+56"
        value={entrada}
        onChangeText={setEntrada}
        placeholder={textos.auth.placeholderCelular}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        autoFocus
        error={error}
      />
    </Pantalla>
  );
}
