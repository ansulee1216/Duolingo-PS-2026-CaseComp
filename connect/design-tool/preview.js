// Screen thumbnail mode: the Screens tab loads the app in small iframes at
// /?design-preview&group=…&screen=…. This page jumps to that screen, stays silent,
// and tells its iframe element where the phone is so the thumbnail can crop to it.

window.__designTool = true; // the Duos iframe checks this to expose its screens

// Thumbnails must never make noise.
HTMLMediaElement.prototype.play = function () { return Promise.resolve(); };
if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
for (const name of ['AudioContext', 'webkitAudioContext']) {
  const Base = window[name];
  if (!Base) continue;
  window[name] = class extends Base {
    constructor(...args) { super(...args); super.suspend(); }
    resume() { return Promise.resolve(); }
  };
}

const params = new URLSearchParams(location.search);
const group = params.get('group');
const screen = params.get('screen');

async function waitFor(fn, ms = 6000) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    try { const v = fn(); if (v) return v; } catch {}
    await new Promise(r => setTimeout(r, 50));
  }
  return null;
}
const settle = (ms = 250) => new Promise(r => setTimeout(r, ms));

async function run() {
  const app = await waitFor(() => window.__designScreens);
  let duosNames;
  if (app) {
    if (group === 'Duos') {
      app.go('Duos', 'Duos');
      const duos = await waitFor(() => document.querySelector('iframe[src^="/character-chat"]')?.contentWindow?.__designScreens);
      if (duos) {
        duosNames = duos.groups.Duos;
        duos.go('Duos', screen);
      }
    } else {
      app.go(group, screen);
    }
  }
  await settle();
  const phone = document.querySelector('.connect-frame');
  const r = phone?.getBoundingClientRect();
  const rect = r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
  window.frameElement?.dispatchEvent(new CustomEvent('design-preview-ready', { detail: { rect, duosNames } }));
}

if (document.readyState === 'complete') run();
else window.addEventListener('load', run, { once: true });
