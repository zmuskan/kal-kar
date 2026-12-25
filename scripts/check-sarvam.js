// One real text call to Sarvam through the app's own code. Costs a few paise.
// Prints what was asked, exactly what came back, and how long it took. Never prints the key.
const realFetch = globalThis.fetch;
const calls = [];
globalThis.fetch = async (url, options) => {
  const start = performance.now();
  const res = await realFetch(url, options);
  const text = await res.text();
  calls.push({ url, status: res.status, ms: Math.round(performance.now() - start), sent: JSON.parse(options.body), text });
  return new Response(text, { status: res.status });
};
const { react } = await import('../src/aunty.js');
const excuse = 'Main kal pakka karungi, aaj mood nahi hai';
const result = await react(
  { ip: 'check', language: process.argv[2] || 'hinglish', level: Number(process.argv[3] || 2), joking: true, paused: false, day: new Date().toISOString().slice(0, 10), taste: { laughed: [], outdated: [], recent: [] } },
  'excuse',
  { dream: 'I want to become an AI engineer in six months', short: 'AI engineer', task: 'Write 10 lines of Python', excuse, kind: 'mood', same_excuse_this_week: 1, older_excuses: [] },
);
for (const c of calls) {
  console.log(`POST ${c.url}  model ${c.sent.model}  HTTP ${c.status}  ${c.ms} ms`);
  console.log(c.text, '\n');
}
console.log('Excuse:', excuse, '\nAunty: ', JSON.stringify(result, null, 2));
if (result.backup || result.fixed || !calls.length) { console.log('\nNOT a live reply: she used a saved line. Reason:', result.reason); process.exitCode = 1; }
