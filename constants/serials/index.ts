import { coast, rail } from './coastRail';
import { forest, library } from './forestLibrary';
import { valley, night } from './valleyNight';
import type { Episode, SerialWorld } from '../../lib/serials';

type Serial = { name: string; hook: string; episodes: Episode[] };
export const serials: Record<SerialWorld, Serial> = {
  1: {
    name: 'El correo del agua',
    hook: 'Una postal para las hijas de la farera lleva a Leire a una dirección que ha desaparecido del plano.',
    episodes: coast,
  },
  2: {
    name: 'La hora de Ane',
    hook: 'Ane vuelve a la radio con Leire para contar en directo lo que ocurría detrás del reloj del andén.',
    episodes: rail,
  },
  3: {
    name: 'Cinco segundos de silencio',
    hook: 'El río ha cubierto la piedra. Leire espera el segundo golpe y oye dos palmadas entre los abetos.',
    episodes: forest,
  },
  4: {
    name: 'El mapa que se lee a oscuras',
    hook: 'Alguien ha dejado una respuesta en el libro del banco. Para leerla, Leire tendrá que cerrar los ojos.',
    episodes: library,
  },
  5: {
    name: 'La última sesión',
    hook: 'Clara encuentra una película de 1978 en la panadería. Para devolverla al teatro, el valle tendrá que reconstruir su historia.',
    episodes: valley,
  },
  6: {
    name: 'La hora prestada',
    hook: 'Una señal de archivo reúne a Leire y Amaia en el observatorio. ¿A qué hora ocurrió realmente?',
    episodes: night,
  },
};
