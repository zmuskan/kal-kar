// Loads before the game. The browser may offer to install while the city is still being built, and it only offers once.
window.kkApp = { offer: null };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.kkApp.offer = e; dispatchEvent(new Event('kk-app')); });
addEventListener('appinstalled', () => { window.kkApp.offer = null; window.kkApp.added = true; dispatchEvent(new Event('kk-app')); });
