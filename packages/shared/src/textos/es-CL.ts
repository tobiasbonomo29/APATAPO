/**
 * Textos de la interfaz en español de Chile. Toda copia visible para la persona vive acá,
 * no en los componentes.
 */
export const textos = {
  general: {
    nombreApp: 'APATAPO',
    reintentar: 'Reintentar',
    continuar: 'Continuar',
    cancelar: 'Cancelar',
    errorInesperado: 'Algo salió mal. Inténtalo de nuevo en unos segundos.',
    sinConexion: 'No tienes conexión a internet.',
  },
  auth: {
    continuarConApple: 'Continuar con Apple',
    continuarConGoogle: 'Continuar con Google',
    continuarConCelular: 'Continuar con tu celular',
    ingresaCelular: 'Ingresa tu número de celular',
    ingresaCodigo: 'Ingresa el código que te enviamos por SMS',
    codigoInvalido: 'El código no es válido o ya venció.',
    demasiadosIntentos: 'Hiciste demasiados intentos. Espera unos minutos y vuelve a probar.',
    cerrarSesion: 'Cerrar sesión',
  },
  onboarding: {
    fechaNacimiento: '¿Cuál es tu fecha de nacimiento?',
    menorDeEdad: 'APATAPO es solo para mayores de 18 años.',
    comuna: '¿En qué comuna vives?',
  },
  permisosSalud: {
    titulo: 'Necesitamos leer tus pasos',
    explicacion:
      'APATAPO solo lee la cantidad de pasos que das para convertirlos en Patas. No leemos ningún otro dato de salud.',
    permitir: 'Permitir acceso a mis pasos',
    denegado:
      'Sin acceso a tus pasos no podemos sumarte Patas. Puedes activarlo cuando quieras desde la configuración.',
    abrirConfiguracion: 'Abrir configuración',
    healthConnectNoInstalado:
      'Para contar tus pasos necesitas la app Health Connect de Google. Instálala y vuelve a APATAPO.',
  },
  web: {
    enConstruccion: 'Sección en construcción.',
    panel: { titulo: 'Panel de comercios' },
    admin: { titulo: 'Backoffice' },
  },
} as const;
