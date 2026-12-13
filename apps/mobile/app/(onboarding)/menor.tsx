import { textos } from '@apatapo/shared';
import { useState } from 'react';
import { useSesion } from '../../src/auth/SesionProvider';
import { eliminarCuenta } from '../../src/auth/proveedores';
import { Boton } from '../../src/ui/Boton';
import { IconoDestacado } from '../../src/ui/IconoDestacado';
import { Pantalla } from '../../src/ui/Pantalla';
import { Texto } from '../../src/ui/Texto';

/** Menor de 18: no continúa. Al salir se elimina la cuenta recién creada. */
export default function MenorDeEdad() {
  const { cerrarSesion } = useSesion();
  const [cargando, setCargando] = useState(false);

  const salir = async () => {
    setCargando(true);
    try {
      await eliminarCuenta();
    } catch {
      await cerrarSesion();
    }
  };

  return (
    <Pantalla
      centrado
      pie={<Boton titulo={textos.general.volver} cargando={cargando} onPress={salir} />}
    >
      <IconoDestacado icono="hand-left-outline" />
      <Texto variante="titulo">{textos.onboarding.menorDeEdad}</Texto>
      <Texto variante="secundario">{textos.onboarding.menorDeEdadDetalle}</Texto>
    </Pantalla>
  );
}
