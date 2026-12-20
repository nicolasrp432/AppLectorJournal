import { practiceTutor, routeTutor } from '../practiceTutor';
import { parseTutorPayload } from '../../supabase/functions/ai-chat/tutor';
import { tutorRequest } from '../tutor';
const ids =
  'shapes center radar tray switch intruder rhythm schulte baseline reading_test reading focus_circle wordspan loci comprehension freereading boss'.split(
    ' ',
  );
function prompt(id: string) {
  return parseTutorPayload(
    tutorRequest(id, 'practice', 'private title', 'private goal', [], '¿Cómo empiezo?'),
  )!.systemInstruction.parts[0].text;
}
it('has independent local guides and server-side strategies for all 17 activities', () => {
  const answers = ids.map((key) => {
    const tip = practiceTutor(key, key, 'Práctica');
    expect(tip.check).toMatch(/¿/);
    expect(tip.example.length).toBeGreaterThan(15);
    expect(prompt(tip.id)).not.toContain('private');
    return prompt(tip.id);
  });
  expect(new Set(answers).size).toBe(17);
  expect(prompt('practice_shapes')).toMatch(/silueta/);
  expect(prompt('practice_center')).toMatch(/centra/);
  expect(prompt('practice_shapes')).not.toMatch(/Pausa visual/);
});
it('recognizes the skill at each route step without trusting client text', () => {
  for (const world of [1, 2, 3, 4, 6])
    for (let step = 1; step <= 12; step++) {
      const tip = routeTutor(world, step, { title: 'T', skill: 'S', goal: 'private goal' });
      expect(tip.hint).toBe('private goal');
      expect(prompt(tip.id)).not.toEqual(prompt('unknown'));
    }
});
