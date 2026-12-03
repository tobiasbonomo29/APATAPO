import { normalizarCelular, textos } from '@apatapo/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { enviarCodigo } from '../../src/auth/proveedores';
import { textoDeError } from '../../src/lib/errores';
import { Boton } from '../../src/ui/Boton';
import { Campo } from '../../src/ui/Campo';
import { Pantalla } from '../../src/ui/Pantalla';
import { Texto } from '../../src/ui/Texto';

export default function Celular() {
  const [entrada, setEntrada] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const enviar = async () => {
    const celular = normalizarCelular(entrada);
    if (!celular) {
      setError(textos.auth.celularInvalido);
      return;
    }
    setError(null);
    setCargando(true);
    try {
      await enviarCodigo(celular);
      router.push({ pathname: '/(auth)/codigo', params: { celular } });
    } catch (e) {
      setError(
        (e as { status?: number }).status === 429
          ? textos.auth.demasiadosIntentos
          : textoDeError(e),
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <Pantalla
      pie={<Boton titulo={textos.auth.enviarCodigo} cargando={cargando} onPress={enviar} />}
    >
      <Texto variante="titulo">{textos.auth.ingresaCelular}</Texto>
      <Texto variante="secundario">{textos.auth.ayudaCelular}</Texto>
      <Campo
        etiqueta="+56"
        value={entrada}
        onChangeText={setEntrada}
        placeholder={textos.auth.placeholderCelular}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        autoFocus
        maxLength={16}
        error={error}
        onSubmitEditing={enviar}
      />
    </Pantalla>
  );
}
