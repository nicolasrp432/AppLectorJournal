import React from 'react';
import { Text } from 'react-native';
import { ReviewPanel } from '../ReviewPanel';
import { memoCases } from '../../../constants/memoCases';
jest.mock('../../ui/Dictation', () => ({ Dictation: () => null }));

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../quests/useAppearance', () => ({
  useAppearance: () => ({ accent: '#123E34', tint: '#123E3414' }),
}));
jest.mock('../../quests/ui', () => ({
  u: {},
  font: {},
  ink: '#122F29',
  teal: '#123E34',
  useReduced: () => true,
  Meter: () => null,
  Reveal: ({ children }: React.PropsWithChildren) => children,
  Button: 'Action',
  Link: 'Link',
}));

const { act, create } = jest.requireActual('react-test-renderer');
let tree: ReturnType<typeof create>;
const onRate = jest.fn();
const args = {
  front: 'Pregunta de prueba',
  back: 'Texto de respuesta',
  hint: 'Ayuda de prueba',
  free: false,
  busy: false,
  index: 0,
  total: 5,
  title: 'Una lectura',
  onRate,
  intervals: { 1: '10 min', 2: '1 día', 3: '3 días', 4: '6 días' },
};
function open(changes: Partial<React.ComponentProps<typeof ReviewPanel>> = {}) {
  act(() => {
    tree = create(<ReviewPanel {...args} {...changes} />);
  });
}
const texts = () =>
  tree.root
    .findAllByType(Text)
    .map((node: { props: { children: unknown } }) => node.props.children);
type Action = {
  props: { accessibilityLabel?: string; label?: string; onPress?: () => void; run?: () => void };
};
const buttons = (): Action[] =>
  tree.root.findAll((node: Action) => !!(node.props.onPress || node.props.run));
function press(label: string) {
  const button = buttons().find(({ props }) => (props.accessibilityLabel ?? props.label) === label);
  const run = button?.props.onPress ?? button?.props.run;
  if (!run) throw Error('No se encontró ' + label);
  act(run);
}
afterEach(() => {
  act(() => tree.unmount());
  onRate.mockReset();
});
it('mantiene ocultas la respuesta y la pista hasta solicitarlas y anuncia los intervalos reales', () => {
  open();
  expect(texts()).not.toContain(args.back);
  expect(texts()).not.toContain(args.hint);
  press('Mostrar respuesta');
  expect(texts()).toContain(args.back);
  expect(buttons()).toHaveLength(4);
  expect(texts()).toEqual(expect.arrayContaining(Object.values(args.intervals)));
  press('Difícil · 1 día');
  expect(onRate).toHaveBeenCalledWith(2, false);
});
it('ofrece solo el reaprendizaje si la respuesta necesitó una pista', () => {
  open();
  press('Ver pista');
  expect(texts()).toContain(args.hint);
  press('Mostrar respuesta');
  expect(buttons()).toHaveLength(1);
  press('Otra vez · 10 min');
  expect(onRate).toHaveBeenCalledWith(1, true);
});
it('en práctica libre avanza sin mostrar calificaciones ni intervalos', () => {
  open({ free: true });
  press('Ver pista');
  press('Mostrar respuesta');
  expect(buttons()).toHaveLength(1);
  expect(texts()).not.toContain('10 min');
  press('Siguiente');
  expect(onRate).toHaveBeenCalledWith(3, true);
});
it('evita penalizar a quien abriría una pista que solo contiene créditos', () => {
  open({ hint: 'Pregunta de comprensión generada con IA' });
  expect(buttons()).toHaveLength(1);
  press('Mostrar respuesta');
  expect(buttons()).toHaveLength(4);
});
const exercise = memoCases.panaderia;
const challenge = { days: 9, exercise };
it('espera una decisión antes de revelar la fuente y separa una aplicación fallida de la nota de recuerdo', () => {
  open({ challenge, source: <Text>Contexto guardado</Text> });
  expect(texts()).toContain(exercise.prompt);
  expect(texts()).not.toContain('Contexto guardado');
  expect(texts()).not.toContain(exercise.why);
  press(exercise.choices[0]);
  expect(texts()).toContain('Contexto guardado');
  expect(texts()).toContain(exercise.why);
  expect(onRate).not.toHaveBeenCalled();
  press('Difícil · 1 día');
  expect(onRate).toHaveBeenCalledWith(2, false, 'missed');
});
it('si omites el reto tu valoración no cuenta como intento de aplicación', () => {
  open({ challenge });
  press('Omitir reto y ver respuesta');
  press('Bien · 3 días');
  expect(onRate).toHaveBeenCalledWith(3, false);
});
it('en texto propio la explicación es opcional y se registra solo la autoevaluación', () => {
  open({ challenge: { days: 5 } });
  press('Comparar mi explicación');
  press('Me faltó justificarlo');
  press('Bien · 3 días');
  expect(onRate).toHaveBeenCalledWith(3, false, 'uncertain');
});
it('la práctica libre y la ayuda no resuelven el reto por el lector', () => {
  open({ challenge, free: true });
  expect(texts()).not.toContain(exercise.prompt);
  press('Mostrar respuesta');
  press('Siguiente');
  expect(onRate).toHaveBeenCalledWith(3, false);
});
