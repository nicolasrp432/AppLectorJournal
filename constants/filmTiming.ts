import { courseScripts, type FilmSlug, type Line } from './courseScripts';
import filmTimes from './filmTimes.json';

export type Cue = { at: number; text: string };

// Where each line starts and how long the film lasts, measured on the recorded voice.
// filmTimes.json comes from the recording, so a new voice moves captions and chapters too.
export function timing(slug: FilmSlug) {
  const { starts, seconds } = filmTimes[slug];
  const cues: Cue[] = [];
  const chapters: { at: number; label: string }[] = [];
  (courseScripts[slug] as readonly Line[]).forEach(([text, chapter], i) => {
    cues.push({ at: starts[i], text });
    if (chapter) chapters.push({ at: starts[i], label: chapter });
  });
  // Whole seconds, like the position the reader's record keeps.
  return { cues, chapters, seconds: Math.floor(seconds) };
}
