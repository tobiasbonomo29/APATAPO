import { z } from 'zod';
import { COMUNAS_RM } from '../constantes/comunas';
import { esFechaValida } from './edad';

export const EDAD_MINIMA = 18;

export const esquemaOnboarding = z.object({
  nombre: z.string().trim().min(2, 'Ingresa tu nombre').max(60),
  fechaNacimiento: z.string().refine(esFechaValida, 'Ingresa una fecha válida'),
  comuna: z.enum(COMUNAS_RM, { error: 'Elige tu comuna' }),
});

export type DatosOnboarding = z.infer<typeof esquemaOnboarding>;
