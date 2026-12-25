// Chooses how Aunty answers an excuse, from what happened after earlier ones.
// Plain rules and no AI, so the choice can be tested and explained to the user.
import { lafdaOf } from './safety.js';

export const APPROACHES = {
  tease: 'APPROACH, teasing: this is new, so have fun with it. One light, specific taunt. End on one small step.',
  scold: 'APPROACH, scolding: they have used this before and it cost them the task. Tell them off like family, about the habit, and use what happened last time. End on one small step.',
  savage: 'APPROACH, savage humour: scolding has already been tried. One devastatingly witty comparison about the pattern, never about them. End on one small step.',
  reverse: 'APPROACH, reverse psychology: do not tell them off. Do not tell them to start, not even at the end. Agree with the excuse far too grandly and send them off to rest like royalty, or bet that they will not last ten minutes, so that they want to prove you wrong.',
  encourage: 'APPROACH, encouragement: a small tease at most. If "last_time" says they finished or worked on it, that is your proof: they had this same excuse and did it anyway. Otherwise, one honest word that makes the step feel small.',
};
const PRIVATE = ['tease', 'encourage'];           // relationships and money: never a scolding
const DOUBT = ['encourage', 'reverse', 'tease'];  // fear of failing

// The latest earlier excuse whose task has since been closed or worked on.
// Choosing to rest is not a failure, so it teaches her nothing.
const judge = past => past.filter((p, i) => p.outcome && p.outcome !== 'rested' && past.findIndex(q => q.task_id === p.task_id) === i);

// past: earlier excuses of the same kind, newest first, from store.history.
export function chooseApproach(past, kind, level) {
  const judged = judge(past), last = judged[0];
  const allowed = lafdaOf(kind).private ? PRIVATE : kind === 'scared' ? DOUBT : level > 1 ? ['scold', 'reverse', 'savage'] : ['scold', 'reverse', 'tease'];
  if (!past.length) return { approach: allowed === DOUBT ? 'encourage' : 'tease', last };
  if (last?.outcome === 'done') return { approach: 'encourage', last };
  if (last?.outcome === 'started') return { approach: allowed.includes('reverse') ? 'reverse' : 'encourage', last };
  // It failed last time, or they are back with it already: do not repeat what was just tried.
  // Of the rest, first something that has worked on this person, then the least recently used.
  const recent = past.slice(0, allowed.length - 1).map(p => p.approach);
  const worked = judged.find(p => p.outcome !== 'postponed' && allowed.includes(p.approach) && p.approach !== recent[0]);
  return { approach: worked?.approach || allowed.find(a => !recent.includes(a)) || allowed.find(a => a !== recent[0]), last };
}
