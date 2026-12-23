import { COLORS as BASE } from '../../constants/colors';
import { font, hair, ink, paper, sub } from '../quests/ui';

// Los ejercicios clásicos nombran así sus letras y grises. Aquí apuntan al
// sistema de components/quests para que todo el entrenamiento se vea igual.
export const FONTS = {
  ...font,
  heading: font.bodyBold,
  headingBold: font.bodyBold,
  headingSemi: font.bodyBold,
};

export const COLORS = {
  ...BASE,
  ink,
  inkLight: ink,
  muted: sub,
  subtle: '#7C8A83',
  border: hair,
  surface: '#EDEFE7',
  canvas: paper,
};
