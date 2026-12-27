// A moving highlight over the whole text. The groups never cross a paragraph and
// stop at punctuation, where the reader rests for a moment.
export type GuideStep = { paragraph: number; words: string; weight: number };

const groupSize = 3;
export function guideSteps(text: string): GuideStep[] {
  const steps: GuideStep[] = [];
  text.split('\n\n').forEach((p, paragraph) => {
    let group: string[] = [];
    const words = p.match(/\S+/g) ?? [];
    words.forEach((word, i) => {
      group.push(word);
      const stop = /[.!?…][»”)]?$/.test(word);
      const comma = /[,;:]$/.test(word);
      if (group.length < groupSize && !stop && !comma && i < words.length - 1) return;
      steps.push({
        paragraph,
        words: group.join(' '),
        weight: group.length + (stop ? 1 : comma ? 0.4 : 0),
      });
      group = [];
    });
  });
  // The rests are paid for by the other groups: at 200 words per minute, 200
  // words last exactly one minute.
  const total = text.match(/\S+/g)?.length ?? 0;
  const scale = total / steps.reduce((sum, s) => sum + s.weight, 0);
  return steps.map((s) => ({ ...s, weight: s.weight * scale }));
}
export const stepDelay = (step: GuideStep, pace: number) => (60000 / pace) * step.weight;
