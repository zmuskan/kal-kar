// The one place that decides what can happen next, and how Aunty, the camera, the sound
// and the table react to it. No DOM and no timers here, so test/next-machine.test.js can check it.

const DECIDE = { CHALLENGE_STARTED: 'running', TASK_POSTPONED: 'postponed', TASK_RESTED: 'rested', EXCUSE_SUBMITTED: 'weighing', LEFT: 'listening', CARE_SHOWN: 'care' };
const CLOCK = { TASK_COMPLETED: 'completed', TASK_WORKED: 'worked', TASK_POSTPONED: 'postponed', CARE_SHOWN: 'care' };
export const TABLE = {
  loading: { SCENE_OPENED: 'listening', CHALLENGE_STARTED: 'running', CHALLENGE_PAUSED: 'held', NOTHING_PLANNED: 'empty' },
  empty: {},
  listening: { EXCUSE_SUBMITTED: 'weighing', CHALLENGE_STARTED: 'running', CARE_SHOWN: 'care' },
  weighing: { CASE_RECALLED: 'recalled', AUNTY_RESPONSE_READY: 'answered', QUESTION_ASKED: 'asking', JOKES_DROPPED: 'serious', CARE_SHOWN: 'care', FAILED: 'listening' },
  asking: { EXCUSE_SUBMITTED: 'weighing', LEFT: 'listening' },
  recalled: { AUNTY_RESPONSE_READY: 'answered' },
  answered: DECIDE,
  serious: DECIDE,
  running: { CHALLENGE_PAUSED: 'held', ...CLOCK },
  held: { CHALLENGE_RESUMED: 'running', ...CLOCK },
  completed: { VERDICT_READY: 'verdict' },
  worked: { CHALLENGE_STARTED: 'running', CARE_SHOWN: 'care' },
  postponed: { TASK_RETURNED: 'listening', CHALLENGE_STARTED: 'running', CARE_SHOWN: 'care' },
  rested: { TASK_RETURNED: 'listening' },
  verdict: {},
  care: { LEFT: 'listening' },
};

// Returns the new state, or null when this event means nothing now (a double tap, a late reply).
export const next = (state, event) => TABLE[state]?.[event] ?? null;

// Aunty's face for the approach the server chose. The server never says how to look, only how she answers.
export const FACE = { tease: 'sarcastic', scold: 'scolding', savage: 'laughing', reverse: 'sarcastic', encourage: 'proud' };

// face, gaze (user | file), shot, cue, cloth (the colour of the table) and whether the case file is out.
export function perform(state, { approach, joking = true, hasFile = false } = {}) {
  const calm = { face: 'neutral', gaze: 'user', shot: 'room', cloth: 'calm', file: false };
  if (!joking && !['running', 'held', 'care'].includes(state)) return calm;
  return {
    loading: { face: 'neutral', gaze: 'user', shot: 'room', cloth: 'talk', file: false },
    empty: calm,
    listening: { face: 'neutral', gaze: 'user', shot: 'room', cloth: 'talk', file: false },
    weighing: { face: 'eyebrow', gaze: 'user', shot: 'talk', cue: 'notice', cloth: 'talk', file: false },
    asking: { face: 'neutral', gaze: 'user', shot: 'talk', cloth: 'talk', file: false },
    recalled: { face: 'eyebrow', gaze: 'file', shot: 'reaction', cue: 'sting', cloth: 'talk', file: true },
    answered: { face: FACE[approach] || 'sarcastic', gaze: 'user', shot: hasFile ? 'file' : 'talk', cue: 'taunt', cloth: 'talk', file: hasFile },
    serious: calm,
    running: joking ? { face: 'eyebrow', gaze: 'user', shot: 'close', cue: 'start', cloth: 'clock', file: false } : { ...calm, cue: 'start', cloth: 'clock' },
    held: joking ? { face: 'sarcastic', gaze: 'user', shot: 'talk', cue: 'pause', cloth: 'clock', file: false } : { ...calm, cue: 'pause', cloth: 'clock' },
    completed: { face: 'laughing', gaze: 'user', shot: 'talk', cue: 'done', cloth: 'win', file: hasFile },
    worked: { face: 'proud', gaze: 'user', shot: 'talk', cue: 'resume', cloth: 'win', file: hasFile },
    postponed: { face: 'disappointed', gaze: 'user', shot: hasFile ? 'file' : 'talk', cue: 'stamp', cloth: 'calm', file: hasFile },
    rested: calm,
    verdict: { face: 'proud', gaze: 'user', shot: 'talk', cue: 'verdict', cloth: 'win', file: false },
    care: { ...calm, face: null, shot: 'away' },
  }[state];
}
