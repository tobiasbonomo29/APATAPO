/**
 * Datos de contacto y textos legales del sitio (/privacidad, /terminos, /eliminar-cuenta,
 * /soporte). La app los abre por URL.
 *
 * PENDIENTE DEL CLIENTE: confirmar razón social, RUT y correos antes del lanzamiento, y que
 * un abogado revise los textos. Son un borrador fiel a lo que hace el sistema hoy.
 */
export const empresa = {
  nombre: 'APATAPO',
  /** Razón social y RUT: los entrega el cliente. Mientras tanto no se muestran. */
  razonSocial: null as string | null,
  rut: null as string | null,
  correoSoporte: 'soporte@apatapo.cl',
  correoPrivacidad: 'privacidad@apatapo.cl',
  ciudad: 'Santiago de Chile',
} as const;

export const rutasLegales = {
  privacidad: '/privacidad',
  terminos: '/terminos',
  eliminarCuenta: '/eliminar-cuenta',
  soporte: '/soporte',
} as const;

export type BloqueLegal = {
  titulo: string;
  parrafos?: readonly string[];
  lista?: readonly string[];
};

export type DocumentoLegal = {
  titulo: string;
  bajada: string;
  actualizado: string;
  bloques: readonly BloqueLegal[];
};

const ACTUALIZADO = '12 de diciembre de 2026';

const privacidad: DocumentoLegal = {
  titulo: 'Política de privacidad',
  bajada:
    'Qué datos usa APATAPO, para qué y cómo puedes ejercer tus derechos. Aplica a la app y a este sitio.',
  actualizado: ACTUALIZADO,
  bloques: [
    {
      titulo: 'Quién es responsable de tus datos',
      parrafos: [
        `${empresa.nombre}, con domicilio en ${empresa.ciudad}, es responsable del tratamiento de los datos personales que se describen aquí, conforme a la Ley N° 19.628 sobre protección de la vida privada y sus modificaciones. Para cualquier consulta sobre privacidad escríbenos a ${empresa.correoPrivacidad}.`,
      ],
    },
    {
      titulo: 'Qué datos usamos',
      lista: [
        'Datos de tu cuenta: número de celular, o el correo y nombre que comparte Apple o Google si entras con ellos.',
        'Datos de perfil: nombre, fecha de nacimiento (solo para confirmar que eres mayor de 18 años) y comuna.',
        'Pasos: solo el total de pasos por día que registra Salud (iPhone) o Health Connect (Android). No leemos ningún otro dato de salud, y descartamos los pasos ingresados a mano.',
        'Ubicación: solo mientras usas la app, para mostrarte los locales cercanos. Se usa para calcular distancias y no la guardamos.',
        'Patas y canjes: los movimientos de tu saldo, los premios que canjeas y dónde.',
        'Datos técnicos: un identificador del dispositivo para prevenir cuentas duplicadas, el token para enviarte avisos si los activas, registros de errores y estadísticas de uso de la app.',
      ],
    },
    {
      titulo: 'Para qué los usamos',
      lista: [
        'Crear tu cuenta y verificar tu identidad.',
        'Convertir tus pasos en Patas, mostrarte tu saldo, tu racha y tu aporte a los desafíos.',
        'Permitir canjes en comercios adheridos.',
        'Prevenir fraudes y abusos del programa, por ejemplo días con una cantidad de pasos inusual o cuentas duplicadas.',
        'Enviarte avisos sobre tus canjes, premios y Patas por vencer, si los activas.',
        'Corregir errores y mejorar la app.',
      ],
      parrafos: ['No vendemos tus datos ni los usamos para publicidad de terceros.'],
    },
    {
      titulo: 'Qué ve un comercio',
      parrafos: [
        'Cuando canjeas un premio, el comercio solo ve el código de 4 dígitos, el premio y su precio en Patas. No ve tu nombre, tu celular ni tus pasos. Los comercios reciben estadísticas agregadas, sin datos que te identifiquen.',
      ],
    },
    {
      titulo: 'Con quién compartimos datos',
      parrafos: [
        'Usamos proveedores que procesan datos por cuenta nuestra y solo para prestar el servicio: Supabase (base de datos y cuentas), Vercel (sitio web), Expo (envío de avisos y actualizaciones de la app), Sentry (registro de errores), PostHog (estadísticas de uso) y el proveedor de mensajes de texto que envía tu código de acceso. Algunos de estos proveedores almacenan datos fuera de Chile, con medidas de seguridad equivalentes.',
        'También podemos entregar datos cuando una autoridad competente lo exija conforme a la ley.',
      ],
    },
    {
      titulo: 'Cuánto tiempo los guardamos',
      parrafos: [
        'Mientras tu cuenta esté activa. Si eliminas tu cuenta, borramos tu perfil, tus pasos, tus Patas, tus canjes y tus avisos de forma inmediata. Los respaldos de la base de datos se renuevan en un plazo máximo de 30 días.',
      ],
    },
    {
      titulo: 'Tus derechos',
      parrafos: [
        `Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a su tratamiento escribiendo a ${empresa.correoPrivacidad} desde el correo o celular asociado a tu cuenta. Puedes eliminar tu cuenta en cualquier momento desde la app (Perfil > Eliminar cuenta). También puedes revocar el acceso a tus pasos, a tu ubicación o a los avisos desde la configuración de tu teléfono.`,
      ],
    },
    {
      titulo: 'Menores de edad',
      parrafos: [
        'APATAPO es solo para mayores de 18 años. Si detectamos una cuenta de una persona menor de edad, la eliminamos.',
      ],
    },
    {
      titulo: 'Seguridad',
      parrafos: [
        'Las comunicaciones viajan cifradas. Cada persona solo puede acceder a sus propios datos, y el acceso del equipo de APATAPO queda registrado.',
      ],
    },
    {
      titulo: 'Cambios a esta política',
      parrafos: [
        'Si cambiamos esta política te avisaremos en la app antes de que el cambio empiece a regir.',
      ],
    },
  ],
};

const terminos: DocumentoLegal = {
  titulo: 'Términos y condiciones',
  bajada: 'Las reglas del programa APATAPO para personas usuarias de la app.',
  actualizado: ACTUALIZADO,
  bloques: [
    {
      titulo: 'Qué es APATAPO',
      parrafos: [
        'APATAPO es un programa gratuito que convierte los pasos que das en Patas, que puedes canjear por premios en comercios adheridos de Santiago de Chile. Al crear una cuenta aceptas estos términos y la política de privacidad.',
      ],
    },
    {
      titulo: 'Quién puede participar',
      lista: [
        'Personas mayores de 18 años, con un celular chileno o una cuenta de Apple o Google.',
        'Una cuenta por persona y por teléfono.',
      ],
    },
    {
      titulo: 'Cómo se ganan las Patas',
      lista: [
        'La app lee el total de pasos diarios de Salud (iPhone) o Health Connect (Android). Los pasos ingresados a mano no cuentan.',
        'La cantidad de pasos por Pata, el tope diario de Patas, el bono de racha y la vigencia de las Patas se informan en la app y en este sitio, y pueden cambiar. Los cambios no afectan las Patas ya ganadas.',
        'Solo se pueden sumar pasos de los días que la app indica.',
        'Los días con una cantidad de pasos inusual pueden quedar en revisión antes de otorgar Patas.',
      ],
    },
    {
      titulo: 'Qué son las Patas',
      lista: [
        'Las Patas son puntos de un programa de fidelización. No son dinero, no se pueden comprar, vender, transferir ni cambiar por dinero.',
        'Las Patas vencen según la vigencia informada en la app; vencen primero las más antiguas. La app te avisa antes de que venzan.',
        'Si eliminas tu cuenta, pierdes las Patas que tengas.',
      ],
    },
    {
      titulo: 'Canjes',
      lista: [
        'Cada premio tiene un precio en Patas, un cupo diario y la frecuencia de canje que indica la app.',
        'Al canjear, la app muestra un código de 4 dígitos con vencimiento que debes mostrar en el local. Las Patas se descuentan cuando el comercio valida el código.',
        'Cada comercio es responsable del premio que entrega. Si tienes un problema con un canje, escríbenos.',
      ],
    },
    {
      titulo: 'Desafíos',
      parrafos: [
        'Los desafíos tienen una meta colectiva, un aporte mínimo, un plazo y un premio que se informan en la app. El premio se entrega a quienes cumplan las condiciones al cierre del desafío.',
      ],
    },
    {
      titulo: 'Uso indebido',
      parrafos: [
        'Simular pasos, usar dispositivos o aplicaciones para generar pasos falsos, crear varias cuentas o cualquier otra forma de obtener Patas de manera indebida permite a APATAPO anular esas Patas y suspender o cerrar la cuenta.',
      ],
    },
    {
      titulo: 'Cambios y término del programa',
      parrafos: [
        'APATAPO puede modificar estos términos o las reglas del programa, avisando en la app con anticipación. Si el programa termina, se informará con al menos 30 días para canjear las Patas vigentes.',
      ],
    },
    {
      titulo: 'Contacto',
      parrafos: [`Para dudas o reclamos escríbenos a ${empresa.correoSoporte}.`],
    },
  ],
};

const eliminarCuenta: DocumentoLegal = {
  titulo: 'Eliminar tu cuenta',
  bajada: 'Cómo eliminar tu cuenta de APATAPO y qué datos se borran.',
  actualizado: ACTUALIZADO,
  bloques: [
    {
      titulo: 'Desde la app',
      lista: [
        'Abre APATAPO y entra a Perfil.',
        'Toca "Eliminar cuenta" y confirma.',
        'La cuenta se elimina en el momento y se cierra la sesión.',
      ],
    },
    {
      titulo: 'Si ya no tienes la app',
      parrafos: [
        `Escríbenos a ${empresa.correoPrivacidad} desde el correo asociado a tu cuenta, o indicando el celular con que te registraste. Te pediremos confirmar que la cuenta es tuya y la eliminaremos en un plazo máximo de 7 días hábiles.`,
      ],
    },
    {
      titulo: 'Qué se borra',
      lista: [
        'Tu cuenta y tu perfil: celular, correo, nombre, fecha de nacimiento y comuna.',
        'Tus pasos, tu saldo y el historial de Patas, canjes, desafíos y avisos.',
        'Tus Patas se pierden y no se pueden recuperar.',
      ],
      parrafos: [
        'Los respaldos de la base de datos se renuevan en un plazo máximo de 30 días. Después de ese plazo no queda ningún dato tuyo.',
      ],
    },
  ],
};

const soporte: DocumentoLegal = {
  titulo: 'Ayuda',
  bajada: '¿Tienes un problema con la app o con un canje? Estamos para ayudarte.',
  actualizado: ACTUALIZADO,
  bloques: [
    {
      titulo: 'Escríbenos',
      parrafos: [
        `Correo: ${empresa.correoSoporte}. Respondemos en días hábiles. Si es sobre un canje, cuéntanos el local, el premio y la hora.`,
      ],
    },
    {
      titulo: 'Mis pasos no aparecen',
      lista: [
        'iPhone: abre Ajustes > Salud > Acceso a datos y dispositivos > APATAPO y activa "Pasos".',
        'Android: abre Health Connect > Permisos de apps > APATAPO y permite "Pasos". Si no tienes Health Connect, instálalo desde Google Play.',
        'Abre APATAPO y desliza hacia abajo en Inicio para sincronizar.',
      ],
    },
    {
      titulo: 'El código de canje venció',
      parrafos: [
        'No se descuentan Patas si el comercio no validó el código. Vuelve a la ficha del local y genera uno nuevo.',
      ],
    },
    {
      titulo: 'Soy un comercio',
      parrafos: [
        'Ingresa al panel de comercios desde este sitio con el correo de tu cuenta. Si necesitas ayuda para registrarte o configurar premios, escríbenos.',
      ],
    },
  ],
};

/** Documentos del sitio, por ruta de rutasLegales. */
export const documentosLegales = { privacidad, terminos, eliminarCuenta, soporte } as const;
