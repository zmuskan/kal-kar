// When a recording is worth sending, and what to say when the microphone can't be used. No browser needed, so it can be tested.
export const LONGEST = 25, SHORTEST = .5, QUIET = .004;
export const cutOff = ({ seconds, peak }) => seconds < SHORTEST ? 'That was too short to hear. Press Speak, talk, then press Stop.' : peak < QUIET ? 'I heard only silence. Check that your microphone isn\u2019t muted, then try again.' : null;
export function whyNoMic({ secure = true, devices = true, recorder = true, error } = {}) {
  if (!secure) return 'The microphone only works on a secure page (https). Type instead.'; if (!devices || !recorder) return 'This browser can\u2019t record. Type instead.'; if (!error) return null;
  return { NotAllowedError: 'The microphone is blocked. Allow it for this site in your browser\u2019s settings, or type instead.', SecurityError: 'The microphone is blocked. Allow it for this site in your browser\u2019s settings, or type instead.', NotFoundError: 'No microphone was found. Plug one in, or type instead.', NotReadableError: 'Another app is using the microphone. Close it and try again, or type instead.' }[error] || 'The microphone didn\u2019t start. Try again, or type instead.';
}
export const clock = s => `0:${String(Math.min(59, Math.floor(s))).padStart(2, '0')}`;
