// Text-to-speech shared by Duo Talk (connect/) and Duos (public/app.js).
// Lines are spoken by a Deepgram neural voice streamed from the server's /tts proxy.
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

// --- Mixed-language lines ------------------------------------------------------
// With `base` set (e.g. 'en-US'), a line is mostly in `base` with bits of `lang`
// mixed in: Chinese/Japanese characters, or "quoted" words for Latin-script
// languages. Each bit is spoken by that language's voice.
const CJK_RUN = /[　-〿぀-ヿ㐀-鿿豈-﫿＀-￯]+/g;
const QUOTED = /"[^"]+"|“[^”]+”/g;
const unquote = (s) =>
  s.replace(/["“”「」]/g, '').replace(/\s+/g, ' ').trim().replace(/^[.,;:!?…—–-]+\s*/, '');
const speakable = (s) => /[\p{L}\p{N}]/u.test(s);

function segments(text, { lang, base }) {
  if (!base) return speakable(text) ? [{ text: unquote(text), lang }] : [];
  const parts = [];
  let last = 0;
  for (const m of text.matchAll(/^(zh|ja|ko)/i.test(lang) ? CJK_RUN : QUOTED)) {
    parts.push({ text: text.slice(last, m.index), lang: base });
    parts.push({ text: m[0], lang });
    last = m.index + m[0].length;
  }
  parts.push({ text: text.slice(last), lang: base });
  const out = [];
  for (const part of parts) {
    if (!speakable(part.text)) continue;
    const prev = out.at(-1);
    if (prev?.lang === part.lang) prev.text += ' ' + part.text;
    else out.push({ ...part });
  }
  // Deepgram's Mandarin voices often give a lone character its Japanese reading
  // (半 as "han"), so Chinese bits inside a mixed line use the browser's voice.
  return out.map((part) => ({ ...part, text: unquote(part.text), local: /^zh/i.test(part.lang) && part.lang !== base }));
}

const ttsUrl = ({ text, lang }, { pitch = 1, character }) => {
  const query = new URLSearchParams({ text, lang, pitch: String(pitch) });
  if (character) query.set('character', character);
  return '/tts?' + query;
};

// --- Prefetch ----------------------------------------------------------------------
// Warms the server's cache for lines we know are coming, two at a time so the
// browser keeps a free connection for whatever is playing now.
const prefetched = new Set();
const queue = [];
let inFlight = 0;
function pump() {
  while (inFlight < 2 && queue.length) {
    const url = queue.shift();
    inFlight++;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .catch(() => prefetched.delete(url))
      .finally(() => { inFlight--; pump(); });
  }
}
export function prefetchSpeech(text, opts = {}) {
  cloudEnabled().then((enabled) => {
    if (!enabled) return;
    for (const part of segments(text, opts)) {
      if (part.local) continue;
      const url = ttsUrl(part, opts);
      if (prefetched.has(url)) continue;
      prefetched.add(url);
      queue.push(url);
    }
    pump();
  });
}

export function stopSpeech() {
  current?.stop();
  current = null;
  try { synth?.cancel(); } catch {}
}

// Resolves when the line finishes, fails, or is stopped.
// pitch picks a voice (low = deeper, high = brighter); rate sets the tempo.
// character: 'lily' (Sienna) or 'cole' gets that character's own voice.
// base: the line's main language when it mixes in `lang` (see segments above).
export function speak(text, opts = {}) {
  const { pitch = 1, rate = 1 } = opts;
  stopSpeech();
  const parts = segments(text, opts);
  return new Promise((resolve) => {
    let settled = false;
    const id = String(Math.random());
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
    const settle = () => {
      if (settled) return;
      settled = true;
      if (current === handle) current = null;
      resolve();
    };
    current = handle;

    const browser = (part, next) => {
      if (handle.stopped || !synth) return next();
      const utter = new SpeechSynthesisUtterance(part.text);
      utter.lang = part.lang;
      utter.pitch = part.local ? 1 : pitch; // the browser's own voice sounds best unshifted
      utter.rate = rate;
      const code = (part.lang || '').toLowerCase();
      const voices = synth.getVoices();
      utter.voice =
        voices.find((v) => v.lang && v.lang.replace('_', '-').toLowerCase() === code) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(code.slice(0, 2))) ||
        null;
      utter.onend = utter.onerror = next;
      synth.speak(utter);
    };

    cloudEnabled().then((enabled) => {
      // Fetch every later part now, so each is ready when the one before it ends.
      if (enabled) parts.slice(1).filter((part) => !part.local).forEach((part) => prefetchSpeech(part.text, { ...opts, lang: part.lang, base: undefined }));
      const play = (i) => {
        if (handle.stopped || i >= parts.length) return settle();
        const part = parts[i];
        const next = () => play(i + 1);
        if (!enabled || !player || part.local) return browser(part, next);
        let fellBack = false;
        const fallback = () => {
          if (fellBack || settled || player.dataset.owner !== id) return;
          fellBack = true;
          browser(part, next);
        };
        player.dataset.owner = id;
        player.onended = () => player.dataset.owner === id && !fellBack && next();
        player.onerror = fallback;
        player.src = ttsUrl(part, opts);
        player.defaultPlaybackRate = rate;
        player.playbackRate = rate;
        player.preservesPitch = true;
        player.play().catch(fallback);
      };
      play(0);
    });
  });
}
