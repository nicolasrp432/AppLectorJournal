import React from 'react';
import { attention, recall } from '../../../constants/lessons';
import { useAcademy } from '../../../store/useAcademy';
import { useStudy } from '../../../store/useStudy';
import { LessonFilm } from '../LessonFilm.web';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../../store/useTrail', () => ({
  useTrail: (select: (s: { owner: string }) => string) => select({ owner: 'iris' }),
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../ui', () => ({ font: {}, ink: '#123E34', u: {} }));

const { act, create } = jest.requireActual('react-test-renderer');
const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
beforeAll(() => {
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { addEventListener: jest.fn(), removeEventListener: jest.fn() },
  });
});
afterAll(() => {
  if (original) Object.defineProperty(globalThis, 'document', original);
  else Reflect.deleteProperty(globalThis, 'document');
});

test('reanuda en el segundo guardado, pausa al cerrar y repite desde cero al terminar', async () => {
  await useAcademy.persist.rehydrate();
  useAcademy.getState().checkpoint('iris', attention, 12);
  const video = {
    currentTime: 0,
    ended: false,
    play: jest.fn().mockResolvedValue(undefined),
    pause: jest.fn(),
  };
  let tree: ReturnType<typeof create>;
  const mount = () =>
    act(() => {
      tree = create(<LessonFilm lesson={attention} onFail={jest.fn()} />, {
        createNodeMock: (el: { type: string }) => (el.type === 'video' ? video : null),
      });
    });
  const button = () => tree.root.findByType('button').props;
  const player = () => tree.root.findByType('video').props;
  mount();
  expect(button()['aria-label']).toBe('Reanudar desde 0:12');
  act(() => {
    button().onClick();
    player().onPlay();
  });
  expect(video.currentTime).toBe(12);
  expect(video.play).toHaveBeenCalledTimes(1);
  video.currentTime = 16.8;
  act(() => tree.unmount());
  expect(video.pause).toHaveBeenCalledTimes(1);
  mount();
  expect(button()['aria-label']).toBe('Reanudar desde 0:16');
  act(() => {
    button().onClick();
    player().onPlay();
  });
  video.currentTime = attention.seconds;
  video.ended = true;
  act(() => player().onEnded({ currentTarget: video }));
  expect(button()['aria-label']).toBe('Repetir clase');
  act(() => button().onClick());
  expect(video.currentTime).toBe(0);
  act(() => tree.unmount());
});

test('la clase suena desde el principio y el botón de silencio lo recuerda', () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<LessonFilm lesson={attention} onFail={jest.fn()} />);
  });
  const press = (label: string) =>
    act(() =>
      tree.root.findAll((n: any) => n.props.accessibilityLabel === label)[0].props.onPress(),
    );
  expect(tree!.root.findByType('video').props.muted).toBe(false);
  press('Silenciar');
  expect(tree!.root.findByType('video').props.muted).toBe(true);
  expect(useStudy.getState().sound).toBe(false);
  press('Activar el sonido');
  expect(tree!.root.findByType('video').props.muted).toBe(false);
  act(() => tree.unmount());
});

test('si Cloudflare falla a mitad, sigue desde el mismo punto con la copia de la web', () => {
  const video = {
    currentTime: 0,
    paused: false,
    error: null as object | null,
    play: jest.fn().mockResolvedValue(undefined),
    pause: jest.fn(),
  };
  const onFail = jest.fn();
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(<LessonFilm lesson={recall} onFail={onFail} />, {
      createNodeMock: (el: { type: string }) => (el.type === 'video' ? video : null),
    });
  });
  const player = () => tree.root.findByType('video').props;
  expect(player().src).toBe(recall.hosted);
  act(() => {
    tree.root.findByType('button').props.onClick();
    player().onPlay();
  });
  video.currentTime = 20;
  act(() => player().onTimeUpdate({ currentTarget: video }));
  video.error = {};
  video.currentTime = 0;
  act(() => player().onError());
  expect(player().src).toBe(recall.src);
  expect(video.currentTime).toBe(20);
  expect(video.play).toHaveBeenCalledTimes(2);
  expect(onFail).not.toHaveBeenCalled();
  act(() => player().onError());
  expect(onFail).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});

test('al abrirse desde su tarjeta empieza solo, y si el navegador lo impide ofrece el botón', async () => {
  const blocked = Object.assign(new Error(), { name: 'NotAllowedError' });
  const video = { currentTime: 0, play: jest.fn().mockRejectedValue(blocked), pause: jest.fn() };
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<LessonFilm lesson={recall} onFail={jest.fn()} auto />, {
      createNodeMock: (el: { type: string }) => (el.type === 'video' ? video : null),
    });
  });
  expect(video.play).toHaveBeenCalledTimes(1);
  expect(tree!.root.findByType('button').props['aria-label']).toMatch(/clase|Reanudar/);
  expect(tree!.root.findAllByProps({ accessibilityRole: 'alert' })).toHaveLength(0);
  act(() => tree.unmount());
});
