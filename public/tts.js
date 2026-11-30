// Text-to-speech shared by Duo Talk (connect/) and Duos (public/app.js).
// Lines are spoken by a Deepgram neural voice fetched from the server's /tts proxy.
// When the server has no TTS key, or a line fails to load or play, it falls back
// to the browser's built-in speechSynthesis so speech never goes missing.

// A zero-length WAV, played inside a click so later awaited playback is allowed.
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
const player = typeof Audio === 'function' ? new Audio() : null;
if (player) player.preload = 'auto';

let cloudReady;
const cloudEnabled = () =>
  (cloudReady ??= fetch('/tts/status')
    .then((r) => (r.ok ? r.json() : {}))
    .then((d) => Boolean(d.enabled))
    .catch(() => false));

let current = null;

// Call from a click handler before any awaited delay (iOS Safari needs it).
export function unlockSpeech() {
  cloudEnabled();
  if (player) {
    player.muted = true;
    player.src = SILENT;
    player.play().catch(() => {}).finally(() => { player.muted = false; });
  }
  if (synth) {
    synth.cancel();
    synth.getVoices();
    synth.speak(new SpeechSynthesisUtterance(''));
  }
}

// The first tap anywhere unlocks playback, so callers rarely need to.
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlockSpeech, { once: true, capture: true });
}

export function stopSpeech() {
  current?.stop();
  current = null;
  try { synth?.cancel(); } catch {}
}

// Resolves when the line finishes, fails, or is stopped.
// pitch picks a voice (low = deeper, high = brighter); rate sets the tempo.
// character: 'lily' (Sienna) or 'cole' gets that character's own voice.
export function speak(text, { lang, pitch = 1, rate = 1, character } = {}) {
  stopSpeech();
  return new Promise((resolve) => {
    let settled = false;
    const handle = {
      stopped: false,
      stop() {
        handle.stopped = true;
        if (player && player.dataset.owner === id) {
          player.pause();
          player.removeAttribute('src');
          player.load();
        }
        settle();
      },
    };
    const id = String(Math.random());
    const settle = () => {
      if (settled) return;
      settled = true;
      if (current === handle) current = null;
      resolve();
    };
    current = handle;

    const browser = () => {
      if (handle.stopped || !synth) return settle();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.pitch = pitch;
      utter.rate = rate;
      const code = (lang || '').toLowerCase();
      const voices = synth.getVoices();
      utter.voice =
        voices.find((v) => v.lang && v.lang.replace('_', '-').toLowerCase() === code) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(code.slice(0, 2))) ||
        null;
      utter.onend = utter.onerror = settle;
      synth.speak(utter);
    };

    cloudEnabled().then((enabled) => {
      if (handle.stopped) return settle();
      if (!enabled || !player) return browser();
      const query = new URLSearchParams({ text, lang, pitch: String(pitch) });
      if (character) query.set('character', character);
      let fellBack = false;
      const fallback = () => {
        if (fellBack || settled || player.dataset.owner !== id) return;
        fellBack = true;
        browser();
      };
      player.dataset.owner = id;
      player.onended = () => player.dataset.owner === id && settle();
      player.onerror = fallback;
      player.src = '/tts?' + query;
      player.defaultPlaybackRate = rate;
      player.playbackRate = rate;
      player.preservesPitch = true;
      player.play().catch(fallback);
    });
  });
}
