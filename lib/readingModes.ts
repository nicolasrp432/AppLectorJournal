export const modes = {
  scroll: 'Libre',
  page: 'Páginas',
  guide: 'Guía',
  chunk: 'Bloques',
  rsvp: 'Palabra fija',
} as const;
export type ReadingMode = keyof typeof modes;
export const wordList = (text: string) => text.match(/\S+/g) ?? [];

export function frame(
  words: string[],
  cursor: number,
  mode: ReadingMode,
  wpm: number,
  guideLength = 18,
  span = 1,
) {
  const group = Math.max(1, Math.min(4, Math.floor(span)));
  const size =
    mode === 'page'
      ? 60
      : mode === 'guide'
        ? Math.max(1, Math.floor(guideLength / group)) * group
        : mode === 'chunk'
          ? 3
          : 1;
  const at = Math.max(0, Math.min(cursor, words.length - 1));
  const start = Math.floor(at / size) * size;
  const end = Math.min(start + size, words.length);
  const highlight = Math.floor(at / group) * group;
  const next = mode === 'guide' ? Math.min(words.length, highlight + group) : end;
  const last = words[next - 1] ?? '';
  const pause = /[.!?…][»”"]?$/.test(last) ? 1.65 : /[,;:]/.test(last) ? 1.25 : 1;
  return {
    highlight,
    start,
    end,
    at,
    next,
    previous: Math.max(0, mode === 'guide' ? highlight - group : start - size),
    delay: Math.round(
      (60000 / Math.max(80, Math.min(400, wpm))) *
        (mode === 'guide' ? next - highlight : end - start) *
        pause,
    ),
  };
}
