import { calculateSM2 } from './sm2';

export type PersonalCard = {
  id: string;
  front: string;
  back: string;
  interval: number;
  repetitions: number;
  ease: number;
  due: number;
};

export function personalCard(id: string, front: string, back: string): PersonalCard {
  return {
    id,
    front: front.trim(),
    back: back.trim(),
    interval: 0,
    repetitions: 0,
    ease: 2.5,
    due: 0,
  };
}

export function readCards(raw: string | null): PersonalCard[] {
  if (raw === null)
    return [
      personalCard(
        'example-1',
        '¿Cómo detectar una conclusión que va más allá de las pruebas?',
        'Busca qué afirma exactamente el texto y qué tendría que ser verdad para aceptar la conclusión.',
      ),
      personalCard(
        'example-2',
        '¿Qué puedo hacer al cerrar un capítulo?',
        'Intenta contar la idea central y un ejemplo sin mirar. Después comprueba qué faltó.',
      ),
    ];
  const cards = JSON.parse(raw);
  if (
    !Array.isArray(cards) ||
    !cards.every(
      (c) =>
        c &&
        typeof c.id === 'string' &&
        typeof c.front === 'string' &&
        typeof c.back === 'string' &&
        [c.interval, c.repetitions, c.ease, c.due].every(Number.isFinite),
    )
  )
    throw new Error('Invalid local cards');
  return cards;
}

export function rateCard(c: PersonalCard, quality: 1 | 3 | 5): PersonalCard {
  const result = calculateSM2(quality, c.interval, c.repetitions, c.ease);
  return {
    ...c,
    interval: result.interval,
    repetitions: result.repetitions,
    ease: result.easeFactor,
    due: result.nextDue.getTime(),
  };
}

export const pendingCards = (cards: PersonalCard[], now: number) =>
  cards.filter((c) => c.due <= now).sort((a, b) => a.due - b.due);
