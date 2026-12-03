import { textos } from '@apatapo/shared';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { enviarCodigo, verificarCodigo } from '../../src/auth/proveedores';
import { Boton } from '../../src/ui/Boton';
import { Campo } from '../../src/ui/Campo';
import { Pantalla } from '../../src/ui/Pantalla';
import { Texto } from '../../src/ui/Texto';

const ESPERA_REENVIO = 60;

export default function Codigo() {
  const { celular } = useLocalSearchParams<{ celular: string }>();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [espera, setEspera] = useState(ESPERA_REENVIO);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const verificar = async (valor = codigo) => {
    if (valor.length !== 6) return;
    setError(null);
    setCargando(true);
    try {
      // Al verificar, la sesión cambia y la navegación avanza sola.
      await verificarCodigo(celular, valor);
    } catch (e) {
      setError(
        (e as { status?: number }).status === 429
          ? textos.auth.demasiadosIntentos
          : textos.auth.codigoInvalido,
      );
    } finally {
      setCargando(false);
    }
  };

  const reenviar = async () => {
    setEspera(ESPERA_REENVIO);
    try {
      await enviarCodigo(celular);
    } catch {
      setError(textos.auth.demasiadosIntentos);
    }
  };

  return (
    <Pantalla
      pie={
        <>
          <Boton
            titulo={textos.auth.verificar}
            cargando={cargando}
            disabled={codigo.length !== 6}
            onPress={() => verificar()}
          />
          <Boton
            variante="texto"
            titulo={espera > 0 ? textos.auth.reenviarEn(espera) : textos.auth.reenviarCodigo}
            disabled={espera > 0}
            onPress={reenviar}
          />
        </>
      }
    >
      <Texto variante="titulo">{textos.auth.ingresaCodigo}</Texto>
      <Texto variante="secundario">{textos.auth.codigoEnviadoA(celular)}</Texto>
      <Campo
        value={codigo}
        onChangeText={(v) => {
          const limpio = v.replace(/\D/g, '').slice(0, 6);
          setCodigo(limpio);
          if (limpio.length === 6) void verificar(limpio);
        }}
        placeholder="000000"
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus
        maxLength={6}
        error={error}
        accessibilityLabel={textos.auth.ingresaCodigo}
      />
    </Pantalla>
  );
}
