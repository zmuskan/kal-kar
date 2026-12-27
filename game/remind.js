// A reminder that really rings: a calendar event with an alarm, for the person's own calendar.
// A web page can't ring once it is closed, so the game doesn't pretend to.
const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ''), plain = s => s.replace(/[\\;,]/g, c => `\\${c}`).replace(/\r?\n/g, ' ');
export const TIMES = { hour: now => new Date(now + 3600e3), tomorrow: now => { const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return d; } };
export function calendarFile(m, when, now = new Date(), id = 'x') {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kal Kar//EN', 'BEGIN:VEVENT', `UID:${id}@kalkar`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(when)}`, `DURATION:PT${m.minutes}M`, `SUMMARY:${plain(m.title)}`, `DESCRIPTION:${plain(m.first_step ? `First: ${m.first_step}` : 'Two minutes is enough to start.')}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${plain(m.title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''];
  // Calendar files allow 75 bytes a line. Longer ones carry on after a space.
  const fold = s => { const out = []; let line = '', n = 0; for (const c of s) { const w = new TextEncoder().encode(c).length; if (n + w > 73) { out.push(line); line = ' '; n = 1; } line += c; n += w; } return [...out, line].join('\r\n'); };
  return lines.map(fold).join('\r\n');
}
export function download(m, when) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([calendarFile(m, when, new Date(), crypto.randomUUID())], { type: 'text/calendar' })); a.href = url; a.download = 'kal-kar-reminder.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
