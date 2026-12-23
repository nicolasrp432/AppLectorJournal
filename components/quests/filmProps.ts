import type React from 'react';
import type { Lesson } from '../../constants/lessons';

export type FilmControl = { seek: (at: number) => void; pause: () => void };
export type FilmProps = {
  lesson: Lesson;
  onFail: () => void;
  // The reader has just pressed play on its card.
  auto?: boolean;
  // The lesson room follows the film and draws its own list of moments.
  room?: boolean;
  control?: React.RefObject<FilmControl | null>;
  onTime?: (second: number) => void;
  onEnd?: () => void;
};
