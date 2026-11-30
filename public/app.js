import { speak, stopSpeech, unlockSpeech, prefetchSpeech } from '/tts.js';
const $ = id => document.getElementById(id);
// Call identity handed over by Duo Talk (?avatar=0-9&voice=real|bright|warm|deep).
// Defaults match Duo Talk's own defaults, so the standalone page behaves the same.
const params = new URLSearchParams(location.search);
let preset = /^[0-9]$/.test(params.get('avatar') ?? '') ? params.get('avatar') : '2';
const VOICES = {
  real: { ratio: 1, label: 'Your voice', short: 'Real' },
  bright: { ratio: 1.25, label: 'Bright voice', short: 'Bright' },
  warm: { ratio: 1.1, label: 'Warm voice', short: 'Warm' },
  deep: { ratio: .78, label: 'Deep voice', short: 'Deep' },
};
// Each avatar portrait's own background color, so frames blend into the art.
const AVATAR_BG = ['#FDF1B0', '#4B4B4B', '#EFE1FC', '#8B6AC7', '#C564A4', '#3660A8', '#FDF1B0', '#D2FBE8', '#E5E5E5', '#8B6AC7'];

// Each role gets its own secret and phrases, so the hints never give away the other person's detail.
const ROLES = [
  {
    secret: 'you have to be home by 8 p.m.',
    phrases: [
      ['七点半可以吗？', 'Qī diǎn bàn kěyǐ ma?', 'Does 7:30 work?'],
      ['我八点以前得回家。', 'Wǒ bā diǎn yǐqián děi huí jiā.', 'I have to be home by 8.'],
      ['我们去哪儿？', 'Wǒmen qù nǎr?', 'Where should we go?'],
    ],
  },
  {
    secret: 'you know a good night market, but you’re only free after 7 p.m.',
    phrases: [
      ['我知道一个很好的夜市。', 'Wǒ zhīdào yí ge hěn hǎo de yèshì.', 'I know a great night market.'],
      ['我七点以后才有空。', 'Wǒ qī diǎn yǐhòu cái yǒu kòng.', 'I’m only free after 7.'],
      ['要不我们去夜市？', 'Yàobù wǒmen qù yèshì?', 'How about the night market?'],
    ],
  },
];
const GOODBYE = ['我得走了，周六见！', 'Wǒ děi zǒu le, zhōuliù jiàn!', 'I have to go. See you Saturday!'];
const WRAP_UP_SECONDS = 30;
// Demo mode: a scripted partner, so Duos can be shown on one device with no mic or second learner.
// You play role 0 (home by 8), the partner plays role 1 (knows a night market, free after 7).
const DEMO_SECONDS = 70;
const DEMO_SCRIPT = [
  ['partner', '你好！周六你有空吗？', 'Hi! Are you free on Saturday?'],
  ['you', '有空！我们去哪儿？', 'I am! Where should we go?'],
  ['partner', '我知道一个很好的夜市。', 'I know a great night market.'],
  ['you', '太好了！几点去？', 'Great! What time?'],
  ['partner', '我七点以后才有空。', 'I’m only free after 7.'],
  ['you', '我八点以前得回家。', 'I have to be home by 8.'],
  ['repeat'],
  ['partner', '哦，那我们七点见吧？', 'Oh, then let’s meet at 7?'],
  ['you', '好！七点在夜市见。', 'OK! See you at the night market at 7.'],
  ['partner', '我得走了，周六见！', 'I have to go. See you Saturday!'],
  ['you', '周六见！', 'See you Saturday!'],
];

let ownVoice = VOICES[params.get('voice')] ?? VOICES.warm;
let own = 'avatar:' + preset;
const isOwn = c => c.startsWith('avatar:');
const art = c => isOwn(c) ? `/avatars/avatar-${c.slice(7)}.webp` : `/${c.toLowerCase()}.png`;
const kind = c => isOwn(c) ? 'own' : c.toLowerCase();
const bg = c => (isOwn(c) && AVATAR_BG[c.slice(7)]) || '#DDF4FF';
// A learner who calls as their own avatar has no name to show.
const nameOf = c => isOwn(c) ? 'Learner' : c;
const partnerCalled = c => isOwn(c) ? 'Your partner' : c;
// Everyone appears as their own avatar and speaks in the voice they chose in Duo Talk.
let character = own;
let session;
let saved = false;
try { saved = localStorage.getItem('character-chat-phrase') === 'saved'; } catch {}

function show(screen) {
  for (const id of ['lobby', 'call', 'recap']) $(id).hidden = id !== screen;
  document.documentElement.dataset.screen = screen;
  if (embedded) {
    document.querySelector('main').scrollTop = 0;
    $('connect-back').hidden = screen === 'call';
    document.getElementById(screen).querySelector('h1, h2').focus({ preventScroll: true });
  }
}
function error(message = '') {
  $('error').textContent = message;
  $('error').hidden = !message;
}
// A short-lived pill over the call stage. tone: info | warn
let noticeTimer;
function notice(text, tone = 'info', ms = 3000) {
  clearTimeout(noticeTimer);
  $('reaction').textContent = text;
  $('reaction').dataset.tone = tone;
  if (text) noticeTimer = setTimeout(() => { $('reaction').textContent = ''; }, ms);
}
async function request(path, data, signal) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: signal ?? AbortSignal.timeout(6000),
  });
  if (!response.ok) throw Error('The connection to the app was lost. Please try again.');
  return response.json();
}
function active(s) { return session === s && !s.stopped; }
function paint(el, who) {
  el.querySelector('img').src = art(who);
  el.style.setProperty('--art-bg', bg(who));
  el.classList.remove('own', 'lily', 'zari', 'speaking');
  el.classList.add(kind(who));
}
function phraseRow([zh, pinyin, english]) {
  const row = document.createElement('div');
  row.setAttribute('role', 'listitem');
  row.innerHTML = '<strong lang="zh-Hans"></strong><span></span><small></small>';
  row.querySelector('strong').textContent = zh;
  row.querySelector('span').textContent = pinyin;
  row.querySelector('small').textContent = english;
  return row;
}
function showPhrases(list) {
  $('hints').replaceChildren(...list.map(phraseRow));
}
function setupCall(role, partner) {
  const r = ROLES[role] ?? ROLES[0];
  $('role').textContent = r.secret;
  showPhrases(r.phrases);
  paint($('partner'), partner);
  paint($('self'), character);
  $('call').style.setProperty('--stage-bg', bg(partner));
  $('partner-name').textContent = nameOf(partner);
  $('partner-meta').textContent = 'Mandarin';
  $('self-label').textContent = ownVoice.short;
  $('self').classList.remove('muted');
}
function release(s) {
  s.stopped = true;
  clearTimeout(s.poll);
  clearTimeout(s.connectTimeout);
  clearTimeout(s.disconnectTimeout);
  clearTimeout(s.connectedTimer);
  clearInterval(s.clock);
  clearInterval(s.health);
  s.timers?.forEach(clearTimeout);
  if (s.demo) stopSpeech();
  cancelAnimationFrame(s.animation);
  s.processed?.getTracks().forEach(track => track.stop());
  s.raw?.getTracks().forEach(track => track.stop());
  s.pc?.close();
  if (s.audio) {
    s.audio.pause();
    s.audio.srcObject = null;
  }
  if (s.context) s.context.close().catch(() => {});
}
function end(s, reason, reward = false, notify = true) {
  if (!active(s)) return;
  release(s);
  if (notify && s.id) request('/leave', { id: s.id, reason }).catch(() => {});
  notice('');
  $('caption').hidden = true;
  const partner = s.partner;
  const talked = Boolean(s.endsAt);
  $('xp').hidden = !reward;
  paint($('recap-avatar'), character);
  $('recap-partner').hidden = !partner;
  if (partner) paint($('recap-partner'), partner);
  $('recap-message').textContent = {
    time: '',
    left: 'You left the call.',
    dropped: 'The connection dropped. Your mic is off.',
    failed: 'The call couldn’t connect.',
  }[reason] ?? `${partnerCalled(partner ?? 'avatar:')} left the call.`;
  $('recap').querySelector('h2').textContent = reward ? 'Call complete' : 'Call ended';
  $('recap').classList.toggle('ended', !reward);
  // Only ask about the plan and offer phrases when the two of you actually talked.
  $('outcome').hidden = !talked;
  $('keep').hidden = !talked;
  const phrases = (ROLES[s.role] ?? ROLES[0]).phrases;
  $('keep-list').replaceChildren(...phrases.map(phraseRow));
  document.querySelectorAll('[data-outcome], [data-rate]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  $('rate').hidden = !partner;
  if (partner) {
    $('rate-art').src = art(partner);
    $('rate-art').style.background = bg(partner);
    $('rate-name').textContent = nameOf(partner);
  }
  $('report').disabled = false;
  $('report').querySelector('span').textContent = 'Report';
  show('recap');
}
function fail(s, message) {
  if (!active(s)) return;
  end(s, 'failed');
  error(message);
}
function analyser(context, source) {
  const node = context.createAnalyser();
  node.fftSize = 512;
  source.connect(node);
  return node;
}
function animate(s) {
  const values = new Float32Array(512);
  for (const [id, node] of [['self', s.localMeter], ['partner', s.remoteMeter]]) {
    if (!node) continue;
    node.getFloatTimeDomainData(values);
    const rms = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0) / values.length);
    $(id).classList.toggle('speaking', rms > .012 && !(id === 'self' && s.muted));
  }
  if (active(s)) s.animation = requestAnimationFrame(() => animate(s));
}
async function prepare(s) {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    throw Error('Microphone access needs HTTPS. Open the shared HTTPS URL, or use localhost on this computer.');
  }
  s.context = new AudioContext();
  await s.context.resume();
  s.raw = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    video: false,
  });
  if (!active(s)) return release(s);
  await s.context.audioWorklet.addModule('/voice.js');
  const source = s.context.createMediaStreamSource(s.raw);
  const filter = new AudioWorkletNode(s.context, 'character-voice', {
    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1],
    processorOptions: { ratio: ownVoice.ratio },
  });
  filter.onprocessorerror = () => fail(s, 'Voice filter failed. The microphone is muted and the call has ended.');
  const eq = s.context.createBiquadFilter();
  eq.type = 'highpass';
  eq.frequency.value = 110;
  const compressor = s.context.createDynamicsCompressor();
  const destination = s.context.createMediaStreamDestination();
  source.connect(filter).connect(eq).connect(compressor).connect(destination);
  s.processed = destination.stream;
  s.localMeter = analyser(s.context, compressor);
  s.raw.getTracks().forEach(track => {
    track.onended = () => fail(s, 'Microphone access ended. Re-enable it and try again.');
  });
  s.context.onstatechange = () => {
    if (active(s) && s.context.state !== 'running') {
      fail(s, 'Audio processing paused. The microphone is muted and the call has ended. Keep the app open during your chat.');
    }
  };
  // Require a running processor before joining. Only destination audio is ever sent.
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Voice filter could not start. Please try again.')), 3000);
    filter.port.onmessage = () => {
      s.lastHeartbeat = performance.now();
      clearTimeout(timeout);
      resolve();
    };
  });
  s.health = setInterval(() => {
    if (performance.now() - s.lastHeartbeat > 2000) {
      fail(s, 'Voice filter stopped. The microphone is muted and the call has ended.');
    }
  }, 500);
}
function enterCall(s, role, partner) {
  s.partner = partner;
  s.role = role;
  setupCall(role, partner);
  show('call');
  $('call').dataset.connection = 'connecting';
  $('timer').textContent = '3:00';
  $('connection').textContent = 'Connecting…';
  $('hints').hidden = false;
  $('help').textContent = 'Hide';
  $('help').setAttribute('aria-expanded', 'true');
  $('repeat').disabled = true;
  notice('');
  $('hear').hidden = true;
  $('mute').setAttribute('aria-label', 'Mute');
  $('mute').setAttribute('aria-pressed', 'false');
  $('caption').hidden = true;
}
async function match(s, event) {
  enterCall(s, event.role, event.partner);
  s.pc = new RTCPeerConnection({ iceServers: event.iceServers });
  s.candidates = [];
  s.processed.getTracks().forEach(track => s.pc.addTrack(track, s.processed));
  s.pc.onicecandidate = ({ candidate }) => {
    if (candidate && active(s)) request('/signal', { id: s.id, kind: 'candidate', value: candidate.toJSON() }).catch(() => fail(s, 'Signaling connection lost. Please try again.'));
  };
  s.pc.ontrack = ({ streams }) => {
    if (s.remoteSource) return;
    s.audio = new Audio();
    s.audio.autoplay = true;
    s.audio.setAttribute('playsinline', '');
    s.audio.srcObject = streams[0];
    s.remoteSource = s.context.createMediaStreamSource(streams[0]);
    s.remoteMeter = analyser(s.context, s.remoteSource);
    playPartner(s);
  };
  s.pc.onconnectionstatechange = () => {
    if (!active(s)) return;
    if (s.pc.connectionState === 'connected') {
      clearTimeout(s.disconnectTimeout);
      $('call').dataset.connection = 'connected';
      if (s.playing || $('hear').hidden) {
        $('connection').textContent = 'Connected';
        clearTimeout(s.connectedTimer);
        s.connectedTimer = setTimeout(() => {
          if (active(s) && $('connection').textContent === 'Connected') $('connection').textContent = '';
        }, 1500);
      }
      ready(s);
    }
    if (s.pc.connectionState === 'disconnected') {
      $('call').dataset.connection = 'reconnecting';
      $('connection').textContent = 'Reconnecting…';
      s.processed.getTracks().forEach(track => { track.enabled = false; });
      clearTimeout(s.disconnectTimeout);
      s.disconnectTimeout = setTimeout(() => fail(s, 'The call connection dropped. Please find a partner again.'), 6000);
    }
    if (s.pc.connectionState === 'connected') {
      s.processed.getTracks().forEach(track => { track.enabled = !s.muted; });
    }
    if (s.pc.connectionState === 'failed') fail(s, 'The call could not connect. Check your network or TURN server setup.');
  };
  s.connectTimeout = setTimeout(() => fail(s, 'The call timed out. Try the same Wi-Fi network or configure TURN using the README.'), 30000);
  animate(s);
  if (event.initiator) {
    await s.pc.setLocalDescription(await s.pc.createOffer());
    await request('/signal', { id: s.id, kind: 'description', value: s.pc.localDescription });
  }
}
function ready(s) {
  if (!active(s) || s.ready || !s.playing || s.pc.connectionState !== 'connected') return;
  s.ready = true;
  request('/ready', { id: s.id }).catch(() => fail(s, 'Unable to start the shared timer. Please try again.'));
}
async function playPartner(s) {
  try {
    await s.audio.play();
    if (!active(s)) return;
    s.playing = true;
    $('hear').hidden = true;
    if ($('connection').textContent.startsWith('Tap')) $('connection').textContent = '';
    ready(s);
  } catch {
    if (active(s)) {
      $('hear').hidden = false;
      $('connection').textContent = 'Tap to hear your partner';
    }
  }
}
async function event(s, item, offset) {
  if (item.type === 'match') return match(s, item);
  if (item.type === 'description') {
    await s.pc.setRemoteDescription(item.value);
    for (const candidate of s.candidates.splice(0)) await s.pc.addIceCandidate(candidate);
    if (item.value.type === 'offer') {
      await s.pc.setLocalDescription(await s.pc.createAnswer());
      await request('/signal', { id: s.id, kind: 'description', value: s.pc.localDescription });
    }
  }
  if (item.type === 'candidate') {
    if (s.pc.remoteDescription) await s.pc.addIceCandidate(item.value);
    else s.candidates.push(item.value);
  }
  if (item.type === 'start') {
    clearTimeout(s.connectTimeout);
    $('repeat').disabled = false;
    s.endsAt = item.endsAt;
    s.offset = offset;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((s.endsAt - Date.now() - s.offset) / 1000));
      $('timer').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
      if (seconds <= WRAP_UP_SECONDS && seconds > 0 && !s.wrapUp) {
        s.wrapUp = true;
        notice('30 seconds left', 'info', 4000);
        $('hints').append(phraseRow(GOODBYE));
      }
      if (seconds === 0) end(s, 'time', true);
    };
    tick();
    s.clock = setInterval(tick, 200);
  }
  if (item.type === 'repeat') notice(`${partnerCalled(s.partner ?? 'avatar:')} wants you to repeat that`, 'warn', 4000);
  if (item.type === 'end') end(s, item.reason, item.reward, false);
}
async function poll(s) {
  try {
    const before = Date.now();
    const response = await request('/poll', { id: s.id });
    const offset = response.now - (before + Date.now()) / 2;
    for (const item of response.events) {
      if (!active(s)) return;
      await event(s, item, offset);
    }
    if (active(s)) s.poll = setTimeout(() => poll(s), 300);
  } catch (cause) { fail(s, cause.message); }
}
async function find() {
  if (session && active(session)) return;
  error();
  show('lobby');
  $('find').disabled = true;
  $('find').textContent = 'Starting your mic…';
  $('own-edit').disabled = true;
  const s = { stopped: false, muted: false };
  session = s;
  try {
    await prepare(s);
    if (!active(s)) return;
    const result = await request('/join', { character });
    s.id = result.id;
    if (!active(s)) { request('/leave', { id: s.id }).catch(() => {}); return; }
    $('queue').textContent = 'Finding a partner…';
    $('lobby').classList.add('searching');
    $('find').hidden = true;
    $('cancel').hidden = false;
    poll(s);
  } catch (cause) {
    if (!active(s)) return;
    release(s);
    const messages = {
      NotAllowedError: 'Your mic permission was denied. Allow it in your browser’s site settings, then try again.',
      NotFoundError: 'No microphone found. Connect one and try again.',
      NotReadableError: 'Your mic is busy or unavailable. Close other apps using it and try again.',
    };
    error(messages[cause.name] ?? cause.message);
    resetLobby();
  }
}
// Resolves after ms unless the session ends first (release clears s.timers).
function wait(s, ms) {
  return new Promise(resolve => s.timers.push(setTimeout(resolve, ms)));
}
function caption(who, zh, english) {
  const card = document.createElement('div');
  card.innerHTML = '<span class="caption-who"></span><strong lang="zh-Hans"></strong><small></small>';
  card.querySelector('.caption-who').textContent = who === 'you' ? 'You' : partnerCalled(session.partner);
  card.querySelector('strong').textContent = zh;
  card.querySelector('small').textContent = english;
  $('caption').replaceChildren(card);
  $('caption').hidden = false;
}
// The demo partner is Cole; your lines use the voice you picked in Duo Talk.
const demoVoice = who => who === 'you'
  ? { lang: 'zh-CN', pitch: ownVoice.ratio, rate: .85 }
  : { lang: 'zh-CN', pitch: ownVoice.ratio > 1.15 ? .8 : 1.3, rate: .85, character: 'cole' };
// Speaks one scripted line in Mandarin, lighting up whoever is talking.
// Uses the neural voice when the server has one, else the browser's Chinese voice;
// with neither it still shows the caption for a reading-length pause.
function say(s, who, zh, english) {
  return new Promise(resolve => {
    const el = $(who === 'you' ? 'self' : 'partner');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      el.classList.remove('speaking');
      resolve();
    };
    const started = Date.now();
    const minimum = Math.max(1800, [...zh].length * 280);
    const settle = () => s.timers.push(setTimeout(finish, Math.max(0, minimum - (Date.now() - started))));
    s.timers.push(setTimeout(finish, minimum + 10000));
    el.classList.toggle('speaking', !(who === 'you' && s.muted));
    caption(who, zh, english);
    if (who === 'you' && s.muted) return settle();
    speak(zh, demoVoice(who)).then(settle);
  });
}
async function runScript(s) {
  let lastYou;
  let lastPartner;
  await wait(s, 900);
  for (const [who, zh, english] of DEMO_SCRIPT) {
    if (!active(s)) return;
    if (who === 'repeat') {
      notice(`${partnerCalled(s.partner)} wants you to repeat that`, 'warn', 3000);
      await wait(s, 1600);
      await say(s, 'you', ...lastYou);
    } else {
      await say(s, who, zh, english);
      if (who === 'you') lastYou = [zh, english];
      else lastPartner = [zh, english];
    }
    // "Say that again?" from you makes the partner repeat their last line.
    if (s.askedRepeat && lastPartner) {
      s.askedRepeat = false;
      await wait(s, 500);
      await say(s, 'partner', ...lastPartner);
    }
    await wait(s, 700);
  }
  await wait(s, 1200);
  end(s, 'time', true);
}
async function demo() {
  if (session && active(session)) return;
  error();
  show('lobby');
  const s = { stopped: false, muted: false, demo: true, timers: [] };
  session = s;
  // Unlock speech (and start loading voices) inside the click, before any awaited delay.
  unlockSpeech();
  // Fetch the whole script during the fake partner search, so no line waits on the network.
  for (const [who, zh] of DEMO_SCRIPT) if (who !== 'repeat') prefetchSpeech(zh, demoVoice(who));
  $('find').hidden = true;
  $('cancel').hidden = false;
  $('own-edit').disabled = true;
  $('queue').textContent = 'Finding a partner…';
  $('lobby').classList.add('searching');
  await wait(s, 1800);
  enterCall(s, 0, 'avatar:' + (preset === '5' ? '0' : '5'));
  await wait(s, 1000);
  $('call').dataset.connection = 'connected';
  $('connection').textContent = 'Connected';
  s.timers.push(setTimeout(() => { if (active(s)) $('connection').textContent = ''; }, 1500));
  event(s, { type: 'start', endsAt: Date.now() + DEMO_SECONDS * 1000 }, 0);
  runScript(s);
}
// Presenter-only switch (Duo Talk's Demo controls, or D anywhere). Shared through localStorage
// with Duo Talk, so it stays on across reloads and flips in both places at once.
const DEMO_KEY = 'duos-demo';
let demoMode = false;
try { demoMode = localStorage.getItem(DEMO_KEY) === 'on'; } catch {}
function showDemoMode() {
  $('demo-badge').hidden = !demoMode;
}
function setDemoMode(on) {
  demoMode = on;
  try { localStorage.setItem(DEMO_KEY, on ? 'on' : 'off'); } catch {}
  showDemoMode();
}
window.addEventListener('storage', ({ key, newValue }) => {
  if (key !== DEMO_KEY) return;
  demoMode = newValue === 'on';
  showDemoMode();
});
window.addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'd' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
  setDemoMode(!demoMode);
});
showDemoMode();
const startCall = () => (demoMode ? demo() : find());
function resetLobby() {
  $('find').disabled = false;
  $('find').hidden = false;
  $('find').textContent = 'Find a partner';
  $('cancel').hidden = true;
  $('queue').textContent = '';
  $('lobby').classList.remove('searching');
  $('own-edit').disabled = false;
}
function showIdentity() {
  character = own;
  document.documentElement.style.setProperty('--own-bg', bg(own));
  $('own-art').src = art(own);
  $('own-voice').textContent = ownVoice.label;
  $('scene-self').src = art(own);
}
showIdentity();
document.documentElement.dataset.screen = 'lobby';
$('find').onclick = startCall;
$('hear').onclick = () => playPartner(session);
$('again').onclick = () => { resetLobby(); startCall(); };
$('change').onclick = () => { resetLobby(); error(); show('lobby'); };
$('cancel').onclick = () => {
  const s = session;
  release(s);
  if (s.id) request('/leave', { id: s.id }).catch(() => {});
  resetLobby();
};
$('leave').onclick = () => end(session, 'left', Boolean(session.endsAt));
$('mute').onclick = () => {
  const s = session;
  s.muted = !s.muted;
  s.processed?.getTracks().forEach(track => { track.enabled = !s.muted; });
  $('mute').setAttribute('aria-label', s.muted ? 'Unmute' : 'Mute');
  $('mute').setAttribute('aria-pressed', String(s.muted));
  $('self').classList.toggle('muted', s.muted);
};
$('help').onclick = () => {
  $('hints').hidden = !$('hints').hidden;
  $('help').textContent = $('hints').hidden ? 'Show' : 'Hide';
  $('help').setAttribute('aria-expanded', String(!$('hints').hidden));
};
$('repeat').onclick = async () => {
  const s = session;
  if (s.demo) {
    s.askedRepeat = true;
    notice('Sent', 'info', 1500);
    return;
  }
  try {
    await request('/repeat', { id: s.id });
    if (active(s)) notice('Sent', 'info', 1500);
  } catch { fail(s, 'The request could not be sent. Please reconnect.'); }
};
document.querySelectorAll('[data-outcome], [data-rate]').forEach(button => {
  button.onclick = () => {
    const group = button.dataset.outcome ? '[data-outcome]' : '[data-rate]';
    document.querySelectorAll(group).forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  };
});
// Prototype only: nothing is sent yet. The button confirms the tap so the flow can be demoed.
$('report').onclick = () => {
  $('report').disabled = true;
  $('report').querySelector('span').textContent = 'Reported';
};
function saveLabel() {
  $('save').textContent = saved ? 'Saved' : 'Save phrases';
  $('save').setAttribute('aria-pressed', String(saved));
}
$('save').onclick = () => {
  try { localStorage.setItem('character-chat-phrase', 'saved'); saved = true; saveLabel(); }
  catch { error('Saving is blocked by this browser. You can still copy the phrases.'); }
};
saveLabel();
function leavePage() {
  const s = session;
  if (s && active(s)) {
    release(s);
    if (s.id) navigator.sendBeacon('/leave', new Blob([JSON.stringify({ id: s.id })], { type: 'application/json' }));
  }
}
window.addEventListener('pagehide', leavePage);

const embedded = window.parent !== window && new URLSearchParams(location.search).has('connect');
if (embedded) {
  // Your avatar is edited in Duo Talk's call identity sheet; edits stream back while it's open.
  $('own-edit').hidden = false;
  $('own-edit').onclick = () => {
    window.parent.postMessage('character-chat:edit-identity', location.origin);
  };
  window.addEventListener('message', ({ origin, source, data }) => {
    if (origin !== location.origin || source !== window.parent || data?.type !== 'character-chat:identity') return;
    if (!/^[0-9]$/.test(String(data.avatar)) || !Object.hasOwn(VOICES, data.voice)) return;
    if (session && active(session)) return; // never swap identity mid-search or mid-call
    preset = String(data.avatar);
    ownVoice = VOICES[data.voice];
    own = 'avatar:' + preset;
    showIdentity();
  });
  document.documentElement.classList.add('connect-chat');
  for (const heading of document.querySelectorAll('main h1, main h2')) heading.tabIndex = -1;
  $('connect-back').hidden = false;
  $('connect-back').addEventListener('click', () => {
    leavePage();
    window.parent.postMessage('character-chat:back', location.origin);
  });
}

// Design tool screen previews. Only active when the local design tool (npm run design) hosts this page.
let designHost = false;
try { designHost = embedded && Boolean(window.parent.__designTool); } catch {}
if (designHost) {
  const sample = () => ({ stopped: false, partner: preset === '0' ? 'avatar:5' : 'avatar:0', role: 0, endsAt: 1 });
  const inCall = ({ hints = true, wrapUp = false, repeat = false } = {}) => {
    session = sample();
    setupCall(0, session.partner);
    show('call');
    $('call').dataset.connection = 'connected';
    $('timer').textContent = wrapUp ? '0:28' : '1:42';
    $('connection').textContent = '';
    $('partner').classList.add('speaking');
    $('repeat').disabled = false;
    $('hints').hidden = !hints;
    $('help').textContent = hints ? 'Hide' : 'Show';
    $('help').setAttribute('aria-expanded', String(hints));
    if (wrapUp) { notice('30 seconds left', 'info', 60000); $('hints').append(phraseRow(GOODBYE)); }
    if (repeat) notice(`${partnerCalled(session.partner)} wants you to repeat that`, 'warn', 60000);
  };
  const recap = (reason, reward, talked = reward) => {
    session = { ...sample(), endsAt: talked ? 1 : undefined };
    end(session, reason, reward, false);
  };
  const screens = {
    'Lobby': () => show('lobby'),
    'Lobby · searching': () => {
      show('lobby');
      $('find').hidden = true;
      $('queue').textContent = 'Finding a partner…';
      $('lobby').classList.add('searching');
      $('cancel').hidden = false;
    },
    'Lobby · mic error': () => { show('lobby'); error('Your mic permission was denied. Allow it in your browser’s site settings, then try again.'); },
    'Call': () => inCall(),
    'Call · phrases hidden': () => inCall({ hints: false }),
    'Call · repeat request': () => inCall({ repeat: true }),
    'Call · 30 seconds left': () => inCall({ wrapUp: true }),
    'Recap · complete': () => recap('time', true),
    'Recap · partner left': () => recap('partner', false, true),
    'Recap · dropped': () => recap('dropped', false, false),
  };
  window.__designScreens = {
    groups: { Duos: Object.keys(screens) },
    go: (group, name) => {
      if (session && active(session) && session.id) { release(session); request('/leave', { id: session.id }).catch(() => {}); }
      session = undefined;
      resetLobby();
      error();
      $('partner').classList.remove('speaking');
      notice('');
      screens[name]();
    },
  };
}
