import { reasons } from './expedition';
import { QUESTS } from '../constants/quests';

export const DAY = 86_400_000;
export type Step = 'read' | 'recall' | 'compare' | 'apply' | 'explain';
export type Mode = 'new' | 'review' | 'practice';
export type Draft = {
  id: string; step: Step; mode: Mode; answer: string; checks: number[];
  order: number[]; reason?: number; selection?: number; choice?: number; sequence?: number[]; started: number; skipped?: boolean;
};
export type Recall = { at: number; answer: string; checks: number[]; skipped: boolean };
export type Entry = Recall & { applied?: boolean; choice?: number; sequence?: number[]; started: number; reviews: Recall[] };
export type Trail = { records: Record<string, Entry>; draft?: Draft; introduced?: boolean; practices?: number[] };
export type Action =
  | { type: 'introDone' }
  | { type: 'start'; id: string; now: number; order: number[] }
  | { type: 'recall' }
  | { type: 'write'; text: string }
  | { type: 'compare'; skip: boolean }
  | { type: 'toggle'; index: number }
  | { type: 'apply' }
  | { type: 'tile'; index: number }
  | { type: 'submitOrder' }
  | { type: 'select'; choice: number }
  | { type: 'reason'; index:number }
  | { type: 'pick'; choice: number }
  | { type: 'finish'; now: number }
  | { type: 'discard' };

export const freshTrail = (): Trail => ({ records: {} });

/** Dos ventanas de práctica, medidas desde la lectura. Si se vuelve tarde,
 * dejar al menos un día entre intentos. Nunca contar un repaso adelantado. */
export function dueAt(record: Entry) {
  if (!record.reviews.length) return record.at + DAY;
  if (record.reviews.length === 1) return Math.max(record.at + 7 * DAY, record.reviews[0].at + DAY);
  return Infinity;
}

export function recommendation(state: Trail, now: number) {
  if (state.draft) return state.draft.id;
  const byTime = QUESTS.filter(q => state.records[q.id] && dueAt(state.records[q.id]) <= now)
    .sort((a,b) => dueAt(state.records[a.id]) - dueAt(state.records[b.id]));
  return (byTime[0] ?? QUESTS.find(q => !state.records[q.id]))?.id;
}

export function optionOrder(length: number, random = Math.random) {
  const values = Array.from({length}, (_,i) => i);
  for (let i=length-1; i>0; i--) {
    const j = Math.floor(random() * (i+1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function solved(q: typeof QUESTS[number], attempt: Pick<Draft, 'choice'|'sequence'> & {applied?:boolean}) {
  if (attempt.applied !== undefined) return attempt.applied;
  const tiles = attempt.sequence;
  if (!tiles) return attempt.choice === q.correct;
  return !!q.sequence && tiles.length === q.sequence.tiles.length && tiles.every((item,i)=>item===i);
}

export function advance(state: Trail, action: Action): Trail {
  const d = state.draft;
  if (action.type === 'introDone') return state.introduced ? state : {...state, introduced:true};
  if (action.type === 'start') {
    const q = QUESTS.find(item => item.id === action.id);
    if (d || !q || action.order.length !== q.options.length ||
        !q.options.every((_,i) => action.order.includes(i))) return state;
    const prev = state.records[q.id];
    const mode: Mode = !prev ? 'new' : dueAt(prev) <= action.now ? 'review' : 'practice';
    const arrange = mode === 'new' && !!q.sequence;
    const order = arrange && action.order.every((v,i)=>v===i) ? [2,0,1] : action.order;
    return { ...state, draft: { id:q.id, mode, started:action.now, order,
      ...(arrange ? {sequence:[]} : {}),
      step: mode === 'review' ? 'recall' : 'read', answer:'', checks:[] } };
  }
  if (!d) return state;
  const quest = QUESTS.find(q => q.id === d.id);
  if (!quest) return state;
  const patch = (change: Partial<Draft>) => ({...state, draft: {...d,...change}});
  switch (action.type) {
    case 'discard': return {...state, draft:undefined};
    case 'recall': return d.step === 'read' ? patch({step:'recall'}) : state;
    case 'write': return d.step === 'recall' ? patch({answer:action.text.slice(0,800)}) : state;
    case 'compare':
      if (d.step !== 'recall' || (!action.skip && !d.answer.trim())) return state;
      return patch({step:'compare', skipped:action.skip, answer:action.skip ? '' : d.answer.trim()});
    case 'toggle': {
      const i = action.index;
      if (d.step !== 'compare' || d.skipped || !quest.ideas[i]) return state;
      return patch({checks: d.checks.includes(i) ? d.checks.filter(n => n !== i) : [...d.checks,i]});
    }
    case 'apply':
      return d.step === 'compare' && d.mode !== 'review' ? patch({step:'apply'}) : state;
    case 'tile': {
      if (d.step !== 'apply' || !d.sequence || !d.order.includes(action.index)) return state;
      const list = d.sequence;
      return patch({sequence:list.includes(action.index)
        ? list.filter(i=>i!==action.index) : [...list, action.index]});
    }
    case 'submitOrder':
      return d.step === 'apply' && d.sequence && d.sequence.length === d.order.length
        ? patch({step:'explain'}) : state;
    case 'select':
      return d.step === 'apply' && !d.sequence && d.order.includes(action.choice) ?
        patch({selection:action.choice,reason:d.selection===action.choice?d.reason:undefined}) : state;
    case 'reason': {
      const reason=reasons[d.id];
      return reason && d.step==='apply' && d.selection!==undefined &&
        (action.index===-1 || reason.options[action.index]) ? patch({reason:action.index}) : state;
    }
    case 'pick':
      if (reasons[d.id] && (d.reason===undefined||action.choice!==d.selection)) return state;
      return d.step === 'apply' && !d.sequence && d.order.includes(action.choice) ?
        patch({step:'explain', choice:action.choice}) : state;
    case 'finish': {
      if (d.mode === 'review' ? d.step !== 'compare' : d.step !== 'explain') return state;
      const records = {...state.records};
      const prev = records[d.id];
      const result = { at:action.now, checks:d.checks, answer:d.answer, skipped:!!d.skipped };
      if (d.mode === 'new' && !prev && (d.choice !== undefined || d.sequence)) {
        records[d.id] = {...result, started:d.started, choice:d.choice, sequence:d.sequence, reviews:[]};
      } else if (d.mode === 'review' && prev && dueAt(prev) <= action.now) {
        records[d.id] = {...prev, reviews:[...prev.reviews,result]};
      }
      const next:Trail = {...state, records, draft:undefined};
      if (d.mode==='practice') next.practices=[...(state.practices??[]),action.now];
      return next;
    }
  }
}

export function summary(state: Trail) {
  const completed = QUESTS.filter(q => state.records[q.id]);
  const applied = completed.filter(q => solved(q, state.records[q.id])).length;
  const reviewed = completed.flatMap(q => state.records[q.id].reviews);
  return {
    completed: completed.length, applied, reviewed:reviewed.length,
    remembered:reviewed.reduce((n,r) => n + r.checks.length,0),
    possible:completed.reduce((n,q) => n+state.records[q.id].reviews.length*q.ideas.length,0),
    // Las estrellas recompensan el trabajo, nunca se interpretan como comprensión.
    stars: completed.length + reviewed.length,
  };
}
