import http from 'node:http';
import { createHmac, randomUUID, randomInt, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';

try { process.loadEnvFile(); } catch {} // optional .env (GEMINI_API_KEY, TURN_*, …)

const clients = new Map();
const demoPassword = process.env.DUOS_DEMO_PASSWORD;
if (process.env.RENDER === 'true' && !demoPassword) {
  throw new Error('Set DUOS_DEMO_PASSWORD before starting the hosted demo.');
}
const sessionLifetime = 8 * 60 * 60;
function equalSecret(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
function signSession(expires) {
  return createHmac('sha256', demoPassword).update('duos-session:' + expires).digest('base64url');
}
function signedIn(req) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)duos_session=([^;]+)/)?.[1] ?? '';
  const [expires, signature] = token.split('.');
  return /^\d+$/.test(expires) && Number(expires) > Date.now() &&
    !!signature && equalSecret(signature, signSession(expires));
}
function signInPage(res, invalid = false) {
  res.writeHead(invalid ? 401 : 200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in to Duos</title>
<style>
body{margin:0;padding:24px;font:1rem system-ui;color:#202820;background:#f4fbec}
main{max-width:24rem;margin:10vh auto;padding:24px;background:white;border-radius:16px}
input,button{box-sizing:border-box;width:100%;padding:12px;margin-top:8px;font:inherit;border-radius:8px}
button{background:#58cc02;color:#172406;font-weight:700;border:0}
</style>
<main><h1>Sign in to Duos</h1>
${invalid ? '<p role="alert">That passcode didn’t match. Try again.</p>' : ''}
<form method="post" action="/sign-in">
<label for="passcode">Demo passcode</label>
<input id="passcode" name="passcode" type="password" autocomplete="current-password" required>
<button type="submit">Sign in</button></form></main></html>`);
}
const duration = Number(process.env.ROUND_SECONDS ?? 180) * 1000;
const iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
if (process.env.TURN_URL && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
  iceServers.push({
    urls: process.env.TURN_URL.split(',').map(url => url.trim()),
    username: process.env.TURN_USERNAME,
    credential: process.env.TURN_CREDENTIAL,
  });
}

const files = {
  '/character-chat': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css'],
  '/connect-chat.css': ['connect-chat.css', 'text/css'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/voice.js': ['voice.js', 'text/javascript'],
  '/tts.js': ['tts.js', 'text/javascript; charset=utf-8'],
  '/lily.png': ['lily.png', 'image/png'],
  '/zari.png': ['zari.png', 'image/png'],
  '/avatars/avatar-0.webp': ['avatars/avatar-0.webp', 'image/webp'],
  '/avatars/avatar-1.webp': ['avatars/avatar-1.webp', 'image/webp'],
  '/avatars/avatar-2.webp': ['avatars/avatar-2.webp', 'image/webp'],
  '/avatars/avatar-3.webp': ['avatars/avatar-3.webp', 'image/webp'],
  '/avatars/avatar-4.webp': ['avatars/avatar-4.webp', 'image/webp'],
  '/avatars/avatar-5.webp': ['avatars/avatar-5.webp', 'image/webp'],
  '/avatars/avatar-6.webp': ['avatars/avatar-6.webp', 'image/webp'],
  '/avatars/avatar-7.webp': ['avatars/avatar-7.webp', 'image/webp'],
  '/avatars/avatar-8.webp': ['avatars/avatar-8.webp', 'image/webp'],
  '/avatars/avatar-9.webp': ['avatars/avatar-9.webp', 'image/webp'],
};
// Neural text-to-speech through Gemini 3.8 Flash TTS. Clients send the line, its
// language and a pitch; the server picks a voice for that pitch so the key never
// leaves here. The model detects the language from the text itself.
const ttsKey = process.env.GEMINI_API_KEY;
const ttsModel = process.env.GEMINI_TTS_MODEL ?? 'gemini-3.8-flash-tts';
const ttsCache = new Map(); // key -> Promise<Buffer>, so identical requests share one call
function ttsVoice(pitch, character) {
  if (character === 'lily') return ['Kore', 'deadpan, dry and a little unimpressed'];
  if (pitch < 0.7) return ['Charon', 'calm, low and steady'];
  if (pitch < 0.9) return ['Umbriel', 'relaxed and easy-going'];
  if (pitch < 1) return ['Vindemiatrix', 'gentle and thoughtful'];
  if (pitch < 1.15) return ['Sulafat', 'warm and friendly'];
  if (pitch < 1.3) return ['Laomedeia', 'upbeat and cheerful'];
  return ['Zephyr', 'bright and lively'];
}
async function synthesize(text, voice, tone) {
  const upstream = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'x-goog-api-key': ttsKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: ttsModel,
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text,
          annotations: [{ type: 'speech_metadata', style: `${tone}, speaking clearly to a language learner` }],
        }],
      }],
      response_format: { type: 'audio' }, // complete 24 kHz mono WAV
      generation_config: { speech_config: [{ voice }] },
    }),
  });
  if (!upstream.ok) throw Error(`${upstream.status} ${(await upstream.text()).slice(0, 300)}`);
  const result = await upstream.json();
  const audio = result.steps?.flatMap(step => step.content ?? []).find(item => item.type === 'audio' && item.data);
  if (!audio) throw Error('response had no audio');
  return Buffer.from(audio.data, 'base64');
}
async function tts(res, params) {
  const text = params.get('text')?.trim() ?? '';
  const lang = params.get('lang') ?? '';
  const pitch = Number(params.get('pitch') ?? 1);
  const character = params.get('character') ?? '';
  if (!text || text.length > 500 || !/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(lang) || !Number.isFinite(pitch)) {
    return json(res, {}, 400);
  }
  const [voice, tone] = ttsVoice(pitch, character);
  const key = [voice, tone, text].join('\n');
  if (!ttsCache.has(key)) {
    ttsCache.set(key, synthesize(text, voice, tone));
    if (ttsCache.size > 300) ttsCache.delete(ttsCache.keys().next().value);
  }
  let wav;
  try {
    wav = await ttsCache.get(key);
  } catch (error) {
    ttsCache.delete(key);
    console.error('TTS request failed:', error.message);
    return json(res, {}, 502);
  }
  res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': wav.length });
  res.end(wav);
}

const fonts = new Set(['/nunito-latin-700-normal.woff2', '/nunito-latin-900-normal.woff2']);
const send = (client, type, data = {}) => {
  if (client.events.length >= 256) return finish(client, 'dropped');
  client.events.push({ type, ...data });
};
function finish(client, reason) {
  const pair = client.pair;
  if (!pair || pair.ended) return;
  pair.ended = true;
  for (const member of pair.members) {
    member.state = 'ended';
    member.events = [{ type: 'end', reason, reward: Boolean(pair.endsAt) }];
  }
}
function leave(client, reason) {
  finish(client, reason);
  clients.delete(client.id);
}
function sweep() {
  const now = Date.now();
  for (const client of clients.values()) {
    if (client.pair?.endsAt && now >= client.pair.endsAt) finish(client, 'time');
    if (now - client.seen > 10_000) leave(client, 'dropped');
  }
}
setInterval(sweep, 250).unref();

function join(character) {
  sweep();
  const waiting = [...clients.values()].filter(client => client.state === 'waiting');
  const client = { id: randomUUID(), character, seen: Date.now(), state: 'waiting', events: [] };
  clients.set(client.id, client);
  if (waiting.length) {
    const partner = waiting[randomInt(waiting.length)];
    const pair = { members: [partner, client], ready: new Set(), ended: false };
    pair.members.forEach((member, index) => {
      member.state = 'paired';
      member.pair = pair;
      send(member, 'match', { initiator: index === 0, role: index, partner: pair.members[1 - index].character, iceServers });
    });
  }
  return client;
}
async function readBody(req) {
  let data = '';
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 32_768) throw Error('Request too large');
  }
  return data;
}
async function body(req) { return JSON.parse(await readBody(req) || '{}'); }
function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'microphone=(self), camera=()');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (demoPassword && req.method === 'POST' && path === '/sign-in') {
      const passcode = new URLSearchParams(await readBody(req)).get('passcode') ?? '';
      if (!equalSecret(passcode, demoPassword)) return signInPage(res, true);
      const expires = Date.now() + sessionLifetime * 1000;
      const secure = process.env.RENDER === 'true' ? '; Secure' : '';
      res.writeHead(303, {
        Location: '/',
        'Set-Cookie': `duos_session=${expires}.${signSession(expires)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionLifetime}${secure}`,
      });
      return res.end();
    }
    if (demoPassword && !signedIn(req)) {
      if (req.method === 'GET' && (path === '/' || path === '/sign-in')) return signInPage(res);
      return json(res, { error: 'Duos demo sign-in required.' }, 401);
    }
    if (req.method === 'GET' && path === '/') {
      const contents = await readFile(new URL('./connect/dist/index.html', import.meta.url));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(contents);
    }
    if (req.method === 'GET' && fonts.has(path)) {
      const contents = await readFile(new URL('./connect/node_modules/@fontsource/nunito/files' + path, import.meta.url));
      res.writeHead(200, { 'Content-Type': 'font/woff2' });
      return res.end(contents);
    }
    if (req.method === 'GET' && Object.hasOwn(files, path)) {
      const [name, type] = files[path];
      const contents = await readFile(new URL('./public/' + name, import.meta.url));
      res.writeHead(200, { 'Content-Type': type });
      return res.end(contents);
    }
    if (req.method === 'GET' && path === '/tts/status') return json(res, { enabled: Boolean(ttsKey) });
    if (req.method === 'GET' && path === '/tts') {
      if (!ttsKey) return json(res, {}, 503);
      return await tts(res, new URL(req.url, 'http://localhost').searchParams);
    }
    if (req.method !== 'POST') return json(res, {}, 404);
    const data = await body(req);
    if (path === '/join' && /^avatar:[0-9]$/.test(data.character)) {
      return json(res, { id: join(data.character).id });
    }
    const client = clients.get(data.id);
    if (!client) return json(res, {}, 410);
    client.seen = Date.now();
    if (path === '/poll') return json(res, { events: client.events.splice(0), now: Date.now() });
    if (path === '/leave') {
      leave(client, data.reason === 'dropped' ? 'dropped' : 'left');
      return json(res, {});
    }
    const pair = client.pair;
    if (!pair || pair.ended) return json(res, {});
    const partner = pair.members.find(member => member !== client);
    if (path === '/signal' && ['description', 'candidate'].includes(data.kind)) {
      send(partner, data.kind, { value: data.value });
    }
    if (path === '/repeat' && pair.endsAt && Date.now() - (client.lastRepeat ?? 0) > 1000) {
      client.lastRepeat = Date.now();
      send(partner, 'repeat');
    }
    if (path === '/ready' && !pair.endsAt) {
      pair.ready.add(client);
      if (pair.ready.size === 2) {
        pair.endsAt = Date.now() + duration;
        pair.members.forEach(member => send(member, 'start', { endsAt: pair.endsAt }));
      }
    }
    json(res, {});
  } catch (error) {
    json(res, {}, error.code === 'ENOENT' ? 404 : 400);
  }
}).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1', () => {
  console.log('Duolingo Connect is ready on port ' + (process.env.PORT ?? 3000));
});

