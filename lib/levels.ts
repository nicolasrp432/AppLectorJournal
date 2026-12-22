// The optional route games share six levels. The first three have no clock. From the fourth
// on there is more to hold in mind, then less time, and finally a new kind of question.
export const levelNames = ['Inicio', 'Base', 'Avance', 'Experto', 'Maestro', 'Leyenda'] as const;
export const maxLevel = levelNames.length;
export const isLevel = (level: unknown): level is number =>
  Number.isInteger(level) && (level as number) >= 1 && (level as number) <= maxLevel;
