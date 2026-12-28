// What a person may use. Everything in the game today is free, and nothing here can take it away.
// There is no payment, no price and no button. This is only the place where a later one would have to be checked: on the server.
export const FREE = ['zoya_text', 'missions', 'focus', 'friends', 'city', 'hollow', 'creator', 'outfits', 'manual', 'safety'];
// Ideas for later. Each stays off until its name is in FEATURES on the server, and then still needs an entitlement.
export const LATER = ['extra_wardrobe', 'extra_rooms', 'extra_city_looks'];
const names = env => String(env.FEATURES || '').split(',').map(s => s.trim()).filter(s => LATER.includes(s));

// Zoya's spoken voice. VOICE=on speaks everywhere, VOICE=app only inside a future installed app, anything else is silent.
// `platform` has to come from something the server has verified. Today nothing does that, so it is always 'web'.
export const voiceFor = (env, platform = 'web') => env.VOICE === 'on' || (env.VOICE === 'app' && platform === 'app');

export function access(all, env = process.env) {
  const one = async (sql, ...v) => (await all(sql, ...v))[0];
  return {
    // The rows are written by hand or by a verified payment, never by a request from the game. An expired or cancelled one counts as nothing.
    async owned(user) { return (await all("SELECT feature FROM entitlements WHERE user_id = $1 AND revoked_at IS NULL AND (until IS NULL OR until > now())", user)).map(r => r.feature); },
    async can(user, feature) { if (FREE.includes(feature)) return true; if (!names(env).includes(feature)) return false; return !!await one("SELECT 1 AS yes FROM entitlements WHERE user_id = $1 AND feature = $2 AND revoked_at IS NULL AND (until IS NULL OR until > now())", user, feature); },
    async list(user) { const on = names(env), mine = on.length ? await this.owned(user) : []; return [...FREE, ...on.filter(f => mine.includes(f))]; },
  };
}
