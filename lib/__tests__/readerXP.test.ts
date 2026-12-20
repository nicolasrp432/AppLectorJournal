import { readerXP } from '../readerXP';
import type { Profile } from '../../types/db';
const profile = (xp: number, route_xp?: number) => ({ xp, route_xp }) as Profile;

it('combines old XP and steps exactly once through two syncs and a purchase', () => {
  expect(readerXP(30, profile(375))).toEqual({ points: 405, earned: 405, pending: 30 });
  expect(readerXP(30, profile(405, 30))).toEqual({ points: 405, earned: 405, pending: 0 });
  expect(readerXP(30, profile(5, 30), 400)).toEqual({ points: 5, earned: 405, pending: 0 });
  expect(readerXP(0, profile(5, 30), 400).points).toBe(5);
  expect(readerXP(40, profile(5, 30), 400)).toEqual({ points: 15, earned: 415, pending: 10 });
});
it('keeps guest scores independent', () => {
  expect(readerXP(10).points).toBe(10);
});
