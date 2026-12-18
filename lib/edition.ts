import { editions } from '../constants/editions';

export type Outcome = 'first' | 'help' | 'retry' | 'shown';
type Stage = 0 | 1 | 2;
export type Round = {
  index: number;
  stage: Stage;
  level: number;
  salt: number;
  picks: number[];
  attempts: number;
  hint: boolean;
  assisted?: boolean;
  checked: boolean;
  results: Outcome[];
};
export type Archive = {
  issues: Outcome[][];
  current?: Round;
  next: number;
  level: number;
  lap: number;
};
export type Move =
  | { type: 'start' }
  | { type: 'pick'; pos: number; value: number }
  | { type: 'assist' | 'hint' | 'check' | 'show' | 'next' };

export const freshArchive = (): Archive => ({ issues: [], next: 0, level: 1, lap: 0 });
export const editionKey = (owner: string) => 'lectorapp:editions:v1:' + owner;
const names: Outcome[] = ['first', 'help', 'retry', 'shown'];
const validResults = (a: Outcome[], n: number) =>
  Array.isArray(a) && a.length === n && a.every((v) => names.includes(v));
const inRange = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n < max;

export function solution(r: Round) {
  const item = editions[r.index];
  return r.stage === 0 ? item.evidence : r.stage === 1 ? item.memory.map(() => 0) : [item.publish];
}
export function ready(r: Round) {
  return r.picks.length === solution(r).length && r.picks.every((p) => p >= 0);
}
export function correct(r: Round) {
  return (
    ready(r) &&
    solution(r).every((n, i) => (r.stage === 0 ? r.picks.includes(n) : r.picks[i] === n))
  );
}

export function recallOptions(r: Round, pos: number) {
  const count = r.level === 2 || (r.level === 1 && pos === 1) ? 3 : 2;
  const alt = (r.salt + pos) % 2;
  const choices = count === 3 ? [0, 1, 2] : [0, 1 + alt];
  const offset = (r.salt + pos) % count;
  return choices.slice(offset).concat(choices.slice(0, offset));
}

export function restoreArchive(raw: string | null): Archive {
  if (!raw) return freshArchive();
  try {
    const a = JSON.parse(raw) as Archive;
    if (
      !inRange(a.next, editions.length) ||
      !inRange(a.level, 3) ||
      !inRange(a.lap, 1e6) ||
      !Array.isArray(a.issues) ||
      a.issues.length !== (a.lap ? editions.length : a.next) ||
      !a.issues.every((row) => validResults(row, 3))
    )
      return freshArchive();
    const r = a.current;
    if (!r) return a;
    if (
      r.index !== a.next ||
      !inRange(r.stage, 3) ||
      !inRange(r.level, 3) ||
      !inRange(r.attempts, 1e6) ||
      !inRange(r.salt, 1e7) ||
      typeof r.hint !== 'boolean' ||
      typeof r.checked !== 'boolean' ||
      !Array.isArray(r.picks) ||
      r.picks.length > solution(r).length ||
      !(r.stage === 0
        ? new Set(r.picks).size === r.picks.length &&
          r.picks.every((n) => inRange(n, editions[r.index].lines.length))
        : r.stage === 1
          ? r.picks.length === solution(r).length &&
            r.picks.every((n, i) => n === -1 || recallOptions(r, i).includes(n))
          : r.picks.every((n) => inRange(n, editions[r.index].headlines.length))) ||
      (r.checked && !ready(r)) ||
      !validResults(r.results, r.stage + Number(r.checked && correct(r)))
    )
      return freshArchive();
    return a;
  } catch {
    return freshArchive();
  }
}

function round(a: Archive, stage: Stage, results: Outcome[], level: number): Round {
  return {
    index: a.next,
    stage,
    results,
    level,
    salt: a.lap * editions.length + a.next + 1,
    picks: stage === 1 ? editions[a.next].memory.map(() => -1) : [],
    attempts: 0,
    hint: false,
    checked: false,
  };
}

export function edit(a: Archive, action: Move): Archive {
  const r = a.current;
  if (!r) return action.type === 'start' ? { ...a, current: round(a, 0, [], a.level) } : a;
  const done = r.checked && correct(r);
  const update = (patch: Partial<Round>) => ({ ...a, current: { ...r, ...patch } });
  if (action.type === 'next' && done) {
    const assisted = r.results[r.stage] !== 'first';
    if (r.stage < 2) {
      const level = assisted ? 0 : Math.min(2, r.level + 1);
      return { ...a, current: round(a, (r.stage + 1) as Stage, r.results, level) };
    }
    const issues = a.issues.slice();
    issues[r.index] = r.results;
    const next = (a.next + 1) % editions.length;
    const independent = r.results.filter((v) => v === 'first').length;
    const level = independent === 3 ? Math.min(2, a.level + 1) : independent < 2 ? 0 : 1;
    return { issues, next, lap: a.lap + Number(next === 0), level };
  }
  if (done) return a;
  if (action.type === 'assist') return update({ assisted: true });
  if (action.type === 'hint') return update({ hint: true });
  if (action.type === 'pick') {
    const { value, pos } = action;
    const item = editions[r.index];
    let picks = r.picks.slice();
    if (r.stage === 0) {
      if (!inRange(value, item.lines.length)) return a;
      if (picks.includes(value)) picks = picks.filter((n) => n !== value);
      else if (picks.length < item.evidence.length) picks.push(value);
      else return a;
    } else if (r.stage === 1) {
      if (!inRange(pos, picks.length) || !recallOptions(r, pos).includes(value)) return a;
      picks[pos] = value;
    } else {
      if (!inRange(value, item.headlines.length)) return a;
      picks = [value];
    }
    return update({ picks, checked: false });
  }
  if (action.type === 'show' && r.checked && r.attempts > 0)
    return update({ picks: solution(r), results: [...r.results, 'shown'] });
  if (action.type !== 'check' || r.checked || !ready(r)) return a;
  if (!correct(r)) return update({ checked: true, attempts: r.attempts + 1 });
  return update({
    checked: true,
    results: [...r.results, r.attempts ? 'retry' : r.hint || r.assisted ? 'help' : 'first'],
  });
}
