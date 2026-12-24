import { initApp } from './app.js';
import { route, setNotFound, startRouter, navigate } from './ui/router.js';
import { homeScreen } from './ui/screens/home.js';
import { songScreen } from './ui/screens/song.js';
import { partPickerScreen } from './ui/screens/part-picker.js';
import { settingsScreen } from './ui/screens/settings.js';
import { lyricsHubScreen } from './games/lyrics/ui/hub.js';
import { sessionScreen, lineScreen, groupScreen, chainScreen } from './games/lyrics/ui/runner.js';
import { partHubScreen } from './games/part/ui/hub.js';
import { partSessionScreen, partPhraseScreen, partGroupScreen } from './games/part/ui/runner.js';
import { partPlayerScreen } from './games/part/ui/player-screen.js';
import { audio } from './music/player.js';

route('/', homeScreen);
route('/reglages', settingsScreen);
route('/chant/:id', songScreen);
route('/chant/:id/voix', partPickerScreen);
route('/chant/:id/paroles', lyricsHubScreen);
route('/chant/:id/paroles/seance', sessionScreen);
route('/chant/:id/paroles/ligne/:lineId', lineScreen);
route('/chant/:id/paroles/groupe/:gkey/:type', groupScreen);
route('/chant/:id/paroles/chanson', chainScreen);
route('/chant/:id/partition', partHubScreen);
route('/chant/:id/partition/seance', partSessionScreen);
route('/chant/:id/partition/phrase/:phraseId', partPhraseScreen);
route('/chant/:id/partition/groupe/:gkey/:type', partGroupScreen);
route('/chant/:id/partition/lecteur', partPlayerScreen);
route('/chant/:id/partition/corriger', (p) => partPlayerScreen({ ...p, fix: true }));
// Leaving a screen stops any sound it started.
window.addEventListener('hashchange', () => audio.stop());
setNotFound(() => navigate('/', { replace: true }));

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

await initApp();
startRouter(document.getElementById('app'));
registerServiceWorker();
