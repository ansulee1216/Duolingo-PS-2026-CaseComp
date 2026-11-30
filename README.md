# Duolingo Connect: Duos

**Practice a language with a real person, disguised as a Duolingo character.**

▶ **Try it live: [duos-case-comp.onrender.com](https://duos-case-comp.onrender.com)** (ask the team for the demo password)

Open **Duos** and pick Lily or Zari. You're matched with a stranger for a three-minute voice call in Mandarin, and you plan a weekend together. Each of you gets a private role, and hints are there if you get stuck. Your voice is pitch-shifted into your character's voice, so you can talk without feeling self-conscious. When the timer runs out, you get XP and a phrase to keep.

The app also includes Ansu Lee's original Connect demos: **Call Lily**, a scripted call, and **Connect Rooms**, with simulated participants. ([Ansu's original prototype](https://github.com/ansulee1216/Duolingo-PS-2026-CaseComp/tree/ansus-mvp/Ansu%27s%20MVP))

## How it works

- **Matchmaking:** One shared lobby. The server pairs waiting players at random and gives each pair private session tokens. You don't need an account or a room code.
- **Voice disguise:** A custom AudioWorklet shifts pitch *before* audio reaches WebRTC (Lily 0.82×, Zari 1.22×, plus a high-pass filter and a compressor). Only the processed audio leaves your device. If the audio pipeline fails, the call ends and the mic is released.
- **The call:** Peer-to-peer WebRTC audio, with speaking indicators, mute, a countdown both players share, Chinese/pinyin/English hints, and a "Say it again" button.
- **Neural voices:** Scripted lines use [Deepgram Flux TTS](https://developers.deepgram.com/docs/flux-tts/voices). Without a key, they fall back to the browser's built-in speech. The voice table is `ttsVoices` in [server.js](server.js).
- **No database:** All state lives in one Node process's memory. It records no audio, and it drops abandoned clients after 10 seconds. Signaling uses short HTTP polling, so the backend needs no dependencies.

## Run it locally

You need Node 22+. In PowerShell, use `npm.cmd` instead of `npm`.

```sh
npm --prefix connect ci   # once
npm start                 # build + serve at http://localhost:3000
npm run dev               # same, with server auto-restart
```

For neural voices, copy `.env.example` to `.env` and add `DEEPGRAM_API_KEY` (ask Angelina for it). `.env.example` also lists the optional settings: port, round length, demo password, and TURN.

### Design mode

`npm run design` opens a Vite dev server with an in-page visual editor at [localhost:5173](http://localhost:5173). Press **Alt+D**, then **P**, and click any element to edit its Tailwind classes, styles, text, or color tokens live. Press **⌘S** to write the change back to the source file. None of this ships in the production build.

## Testing with two people

Microphones only work over HTTPS (or on localhost), so phones need a tunnel:

```sh
cloudflared tunnel --url http://127.0.0.1:3000
```

Both people open the `trycloudflare.com` URL, tap **Duos**, and tap **Find a partner**. Wear headphones. If the two of you match but the call times out, your network probably needs a TURN relay. Set `TURN_URL`, `TURN_USERNAME`, and `TURN_CREDENTIAL` in `.env`.

Things to check by ear: are all four Mandarin tones still clear after the pitch shift (try 妈 麻 马 骂)? Can a listener repeat 七点半可以吗？ without looking at the hint? If tones blur, move the pitch ratios in [public/app.js](public/app.js) closer to 1.

## Deploying

Production runs as a single Render web service:

| Setting | Value |
| --- | --- |
| Build | `npm --prefix connect ci && npm run build` |
| Start | `node server.js` |
| Env | `HOST=0.0.0.0`, `DUOS_DEMO_PASSWORD` (required), `DEEPGRAM_API_KEY`, TURN vars as needed |

Keep it to **one instance**, because pairing state lives in memory.

## Verification

An automated Playwright check runs two simulated browsers through a full 12-second call. See [verification/RESULTS.md](verification/RESULTS.md) for the results.

```sh
npm --prefix connect install --no-save playwright
npm run build && node verification/browser-check.mjs
```

---

<sub>The Lily and Zari portraits in `public/` were AI-generated for this case competition prototype.</sub>
