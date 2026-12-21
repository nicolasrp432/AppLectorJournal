import React from 'react';
import { Text } from 'react-native';
import { WeekChart } from '../WeekChart';
import { type DayCounts, calendarDay } from '../../../lib/activity';

jest.mock('../useAppearance', () => ({ useAppearance: () => ({ accent: '#123E34' }) }));
jest.mock('../ui', () => ({ useReduced: () => true, font: {}, u: {} }));
jest.mock('../Guide', () => ({ Guide: () => null }));
const { act, create } = jest.requireActual('react-test-renderer');
const today = calendarDay(new Date(2026, 11, 21).getTime());
const entry = (total: number): DayCounts => ({
  mission: 0,
  review: 0,
  practice: total,
  classic: 0,
  total,
});
const report = {
  days: new Map([
    [today - 7, entry(8)],
    [today - 6, entry(2)],
    [today - 1, entry(1)],
  ]),
  today,
  earliest: today - 7,
  streak: 1,
  best: 2,
};
const detail = (d?: DayCounts) => (d ? String(d.total) + ' libres' : 'Sin sesiones');

it('counts only the last seven dates across Monday and exposes a selectable breakdown', async () => {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<WeekChart report={report} detail={detail} />);
  });
  const bars = () =>
    tree.root.findAll(
      (el: { props: { accessibilityRole?: string; onPress?: () => void } }) =>
        el.props.accessibilityRole === 'button' && !!el.props.onPress,
    );
  const text = () =>
    tree.root
      .findAllByType(Text)
      .map((el: { props: { children: string | string[] } }) => [el.props.children].flat().join(''));
  expect(bars()).toHaveLength(7);
  expect(text()).toContain('3 sesiones');
  expect(bars()[6].props.accessibilityState.selected).toBe(true);
  await act(async () => bars()[0].props.onPress());
  expect(bars()[0].props.accessibilityState.selected).toBe(true);
  expect(text().join(' ')).toContain('2 libres');
  await act(async () =>
    tree.update(
      <WeekChart report={{ ...report, days: new Map(), today: today + 1 }} detail={detail} />,
    ),
  );
  expect(text()).toContain('0 sesiones');
  expect(bars()[6].props.accessibilityState.selected).toBe(true);
  await act(async () => tree.unmount());
});
