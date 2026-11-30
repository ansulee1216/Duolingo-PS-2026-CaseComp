import React, { useState, useEffect, useRef, useMemo } from 'react';
import { speak, stopSpeech as stopTts, prefetchSpeech } from '../../public/tts.js';
import lilyIcon from './assets/lily-icon.png';
import lilyFull from './assets/lily-full.png';
import avatar0 from '../../public/avatars/avatar-0.webp';
import avatar1 from '../../public/avatars/avatar-1.webp';
import avatar2 from '../../public/avatars/avatar-2.webp';
import avatar3 from '../../public/avatars/avatar-3.webp';
import avatar4 from '../../public/avatars/avatar-4.webp';
import avatar5 from '../../public/avatars/avatar-5.webp';
import avatar6 from '../../public/avatars/avatar-6.webp';
import avatar7 from '../../public/avatars/avatar-7.webp';
import avatar8 from '../../public/avatars/avatar-8.webp';
import avatar9 from '../../public/avatars/avatar-9.webp';
import {
  Mic,
  MicOff,
  PhoneOff,
  ShieldCheck,
  ShieldAlert,
  Flame,
  Gem,
  Heart,
  Home,
  ChevronLeft,
  User,
  Users,
  Sparkles,
  Keyboard,
  Send,
  ChevronRight,
  EyeOff,
  Play,
  X,
  Signal,
  Wifi,
  BatteryFull,
  Lock,
  Check,
  Flag,
  Clock,
  MessageCircle,
  Bot,
  AudioLines,
  Star,
  BookOpen,
  Languages,
  Turtle
} from 'lucide-react';

/* ==========================================================================
   DUO TALK — PROTOTYPE
   Tap Duo Talk → choose Lily (AI) or a real learner → your avatar speaks for
   you. Avatars only, no camera; real vs. synthetic voice is the user's call.
   ========================================================================== */

// --- Design tokens (Duolingo palette names) ---------------------------------
const C = {
  feather: '#58CC02',
  featherDark: '#58A700',
  mask: '#89E219',
  seaSponge: '#D7FFB8',
  macaw: '#1CB0F6',
  macawDark: '#1899D6',
  iguana: '#DDF4FF',
  blueJay: '#84D8FF',
  humpback: '#2B70C9',
  cardinal: '#FF4B4B',
  cardinalDark: '#EA2B2B',
  bee: '#FFC800',
  beeDark: '#E5B400',
  fox: '#FF9600',
  beetle: '#CE82FF',
  beetleDark: '#A568CC',
  eel: '#4B4B4B',
  wolf: '#777777',
  hare: '#AFAFAF',
  swan: '#E5E5E5',
  polar: '#F7F7F7',
  night: '#131F24',
  nightCard: '#202F36',
  nightBorder: '#37464F'
};

// Duolingo-style rounded flags (emoji flags render inconsistently and look off-brand)
const starPts = (cx, cy, r, rot = -90) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = ((rot + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r * 0.4 : r;
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

const FLAG_ART = {
  ES: (
    <>
      <rect width="32" height="24" fill="#C60B1E" />
      <rect y="6" width="32" height="12" fill="#FFC400" />
      <rect x="7" y="9" width="5" height="6" rx="1" fill="#C60B1E" />
      <rect x="8.5" y="10.5" width="2" height="3" fill="#FFC400" />
    </>
  ),
  JA: (
    <>
      <rect width="32" height="24" fill="#fff" />
      <circle cx="16" cy="12" r="6.5" fill="#BC002D" />
    </>
  ),
  ZH: (
    <>
      <rect width="32" height="24" fill="#DE2910" />
      <polygon points={starPts(7, 7, 4)} fill="#FFDE00" />
      {[[13, 3], [15, 6], [15, 10], [13, 13]].map(([x, y], i) => (
        <polygon key={i} points={starPts(x, y, 1.3, -90 + i * 20)} fill="#FFDE00" />
      ))}
    </>
  ),
  EN: (
    <>
      <rect width="32" height="24" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 24) / 13} width="32" height={24 / 13} fill="#B22234" />
      ))}
      <rect width="14" height={(24 * 7) / 13} fill="#3C3B6E" />
      {[[3, 3], [7, 3], [11, 3], [5, 6.5], [9, 6.5], [3, 10], [7, 10], [11, 10]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r=".8" fill="#fff" />
      ))}
    </>
  ),
  KO: (
    <>
      <rect width="32" height="24" fill="#fff" />
      <path d="M10 12a6 6 0 0112 0z" fill="#CD2E3A" />
      <path d="M10 12a6 6 0 0012 0z" fill="#0047A0" />
      <circle cx="13" cy="12" r="3" fill="#CD2E3A" />
      <circle cx="19" cy="12" r="3" fill="#0047A0" />
      {[[4, 4, 35], [26, 4, -35], [4, 18, -35], [26, 18, 35]].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x + 1.5} ${y + 1.5})`} fill="#000">
          <rect x={x} y={y} width="3" height=".7" />
          <rect x={x} y={y + 1.2} width="3" height=".7" />
          <rect x={x} y={y + 2.4} width="3" height=".7" />
        </g>
      ))}
    </>
  ),
  FR: (
    <>
      <rect width="32" height="24" fill="#fff" />
      <rect width="11" height="24" fill="#0055A4" />
      <rect x="21" width="11" height="24" fill="#EF4135" />
    </>
  ),
  HI: (
    <>
      <rect width="32" height="24" fill="#fff" />
      <rect width="32" height="8" fill="#FF9933" />
      <rect y="16" width="32" height="8" fill="#138808" />
      <circle cx="16" cy="12" r="3" fill="none" stroke="#000080" strokeWidth="1" />
      <circle cx="16" cy="12" r=".8" fill="#000080" />
    </>
  )
};

const CourseFlag = ({ code, width = 32, className = '', style }) => {
  const id = `flag-clip-${code}`;
  return (
    <svg
      width={width}
      height={(width * 24) / 32}
      viewBox="0 0 32 24"
      className={`inline-block shrink-0 align-middle ${className}`}
      style={style}
      role="img"
      aria-label={LANGS[code]?.name ?? code}
    >
      <defs>
        <clipPath id={id}>
          <rect width="32" height="24" rx="4.5" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>{FLAG_ART[code]}</g>
      <rect x="1" y="1" width="30" height="22" rx="3.5" fill="none" stroke="rgba(0,0,0,.14)" strokeWidth="2" />
    </svg>
  );
};

const PHONE_W = 390;
const PHONE_H = 844;

// --- Sound effects (one shared AudioContext) --------------------------------
let sharedAudioCtx = null;
const getAudioCtx = () => {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
  if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
  return sharedAudioCtx;
};

const TONES = {
  pop: [{ f: [520, 880], t: 0, d: 0.07, type: 'sine', g: 0.12 }],
  ring: [
    { f: [660, 880], t: 0, d: 0.2, type: 'triangle', g: 0.12 },
    { f: [660, 880], t: 0.25, d: 0.2, type: 'triangle', g: 0.12 }
  ],
  connect: [523.25, 659.25, 783.99].map((f, i) => ({ f: [f], t: i * 0.08, d: 0.25, type: 'triangle', g: 0.14 })),
  match: [523.25, 659.25, 783.99, 1046.5].map((f, i) => ({ f: [f], t: i * 0.07, d: 0.3, type: 'triangle', g: 0.13 })),
  block: [310, 230].map((f, i) => ({ f: [f], t: i * 0.11, d: 0.18, type: 'sawtooth', g: 0.1 })),
  hangup: [480, 340].map((f, i) => ({ f: [f], t: i * 0.09, d: 0.16, type: 'sine', g: 0.14 }))
};

const playDuoSound = (type) => {
  try {
    const ctx = getAudioCtx();
    if (!ctx || !TONES[type]) return;
    const now = ctx.currentTime;
    TONES[type].forEach(({ f, t, d, type: wave, g }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(f[0], now + t);
      if (f[1]) osc.frequency.exponentialRampToValueAtTime(f[1], now + t + d * 0.6);
      gain.gain.setValueAtTime(g, now + t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + d + 0.02);
    });
  } catch (e) {
    // Autoplay restrictions — ignore
  }
};

// --- Text-to-speech that resolves when the line finishes --------------------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isCJK = (s) => /[぀-ヿ㐀-鿿]/.test(s);

// Parenthesised romanization/translation is shown, not spoken.
const spokenText = (text) => text.replace(/\([^)]*\)/g, '').trim();

const speakLine = (text, { lang, pitch = 1, rate = 1, character, base }) =>
  new Promise((resolve) => {
    const clean = spokenText(text);
    const estimate = Math.min(9000, Math.max(1400, clean.length * (isCJK(clean) ? 190 : 62)));
    const minMs = Math.min(estimate, 1600);
    const started = Date.now();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const remaining = minMs - (Date.now() - started);
      setTimeout(resolve, Math.max(0, remaining));
    };
    speak(clean, { lang, pitch, rate, character, base }).then(finish);
    setTimeout(finish, estimate + 8000); // safety net if playback never reports the end
  });

const stopSpeech = stopTts;

// Split "main text (romanization / translation)" into two display lines
const splitSub = (text) => {
  const m = text.match(/^([\s\S]*?)\s*\(([^)]*)\)\s*$/);
  return m ? { main: m[1], sub: m[2] } : { main: text, sub: null };
};

// The bracketed part is "romanization | English" (Chinese), or one of the two:
// English on Lily's lines, romanization on the learner's.
const subParts = (sub, me) => {
  if (!sub) return { roman: null, english: null };
  const [first, english] = sub.split(' | ');
  if (english !== undefined) return { roman: first, english };
  return me ? { roman: first, english: null } : { roman: null, english: first };
};
const joinSub = ({ roman, english }) => [roman, english].filter(Boolean).join(' | ') || null;

// Lily speaks only the course language, in her own voice for that language.
const LILY_VOICE = { pitch: 0.8, rate: 0.95, character: 'lily' };
const LILY_SLOW_RATE = 0.72;

// Match what the learner said or typed to the closest scripted reply, so free
// speech still moves the conversation along. Compares words for Latin scripts
// and character pairs for Chinese/Japanese; ties and no overlap pick the first.
const normalizeSpeech = (s) =>
  spokenText(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const speechUnits = (s) => {
  const n = normalizeSpeech(s);
  if (isCJK(n)) {
    const chars = n.replace(/\s/g, '');
    return new Set(chars.length < 2 ? [chars] : Array.from({ length: chars.length - 1 }, (_, i) => chars.slice(i, i + 2)));
  }
  return new Set(n.split(' ').filter((w) => w.length > 1));
};
const closestOption = (heard, options) => {
  const said = speechUnits(heard);
  let best = options[0];
  let bestScore = 0;
  options.forEach((o) => {
    const units = speechUnits(o.say);
    let shared = 0;
    units.forEach((u) => said.has(u) && shared++);
    const score = units.size ? shared / units.size : 0;
    if (score > bestScore) {
      best = o;
      bestScore = score;
    }
  });
  return best;
};

// --- Synthetic voice options -------------------------------------------------
const SYNTH_VOICES = [
  { id: 'bright', label: 'Bright', pitch: 1.4, rate: 1.03 },
  { id: 'warm', label: 'Warm', pitch: 1.0, rate: 0.97 },
  { id: 'deep', label: 'Deep', pitch: 0.55, rate: 0.92 }
];

/* ==========================================================================
   CHARACTER ART (from the original MVP — swap for official design-system
   assets before anything ships)
   ========================================================================== */
// Official Lily art: a tight head crop for icons, the full figure for the call stage
const LilyAvatarSVG = ({ isSpeaking = false, isCardIcon = false }) => (
  <div className="w-full h-full select-none flex items-end justify-center" style={{ background: '#E6DEFF' }}>
    <img
      src={isCardIcon ? lilyIcon : lilyFull}
      alt=""
      draggable={false}
      className={`${isCardIcon ? 'w-full h-full object-cover' : 'h-[92%] w-auto object-contain'} ${isSpeaking ? 'duo-talk' : ''}`}
    />
  </div>
);

// Learner avatars: square portraits on flat backgrounds. AVATAR_BG is each
// portrait's own background color, so frames of any shape blend into the art.
const AVATAR_SRC = [avatar0, avatar1, avatar2, avatar3, avatar4, avatar5, avatar6, avatar7, avatar8, avatar9];
const AVATAR_BG = ['#FDF1B0', '#4B4B4B', '#EFE1FC', '#8B6AC7', '#C564A4', '#3660A8', '#FDF1B0', '#D2FBE8', '#E5E5E5', '#8B6AC7'];

// crop zooms to the face for small round tokens; contain keeps the whole
// portrait visible on wide stages (the matching background hides the edges).
const PeerAvatar = ({ preset = 0, isSpeaking = false, crop = false, contain = false }) => (
  <div className="w-full h-full overflow-hidden select-none" style={{ background: AVATAR_BG[preset] }}>
    <div className={`w-full h-full ${isSpeaking ? 'avatar-talk' : ''}`}>
      <img
        src={AVATAR_SRC[preset]}
        alt=""
        draggable={false}
        className={`w-full h-full ${contain ? 'object-contain object-bottom' : 'object-cover'}`}
        style={crop ? { transform: 'scale(1.55)', transformOrigin: '50% 36%' } : undefined}
      />
    </div>
  </div>
);

/* ==========================================================================
   CONVERSATION CONTENT
   Lily speaks only the course language. Each of her lines is
   "target text (English)"; the English is shown, never spoken.

   Chinese lines carry pinyin too: "汉字 (pinyin | English)", shown with
   the English under the pinyin.

   A call walks a small dialogue graph. Lily asks something (node.line), the
   learner picks or says a reply (node.options), and Lily reacts to that
   specific reply (option.reply, with option.tip as feedback) before moving to
   option.next. Options without `next` end the call. `stiff` marks textbook
   phrasing Lily gently pushes back on, so a learner hears the natural version.
   ========================================================================== */
const COURSES = [
  {
    code: 'ES',
    name: 'Spanish',
    speechLang: 'es-ES',
    voicePreview: '¡Hola! Encantado de conocerte.',
    lily: {
      repeat: { say: '¿Puedes repetirlo más despacio? (Can you say that again, slower?)', reply: 'Vale. Más despacio. (Okay. Slower.)' },
      start: 'coffee',
      nodes: {
        coffee: {
          line: 'Hola. Aquí en Madrid hace un calor horrible. ¿Cómo pedirías un café con hielo? (Hi. It\'s brutally hot here in Madrid. How would you order an iced coffee?)',
          options: [
            {
              label: 'Order like a local',
              say: '¡Buenas! Me pones un café con hielo, porfa.',
              reply: '¿"Me pones" y "porfa"? Vale, estoy un poco impresionada. (“Me pones” and “porfa”? Okay, I\'m a little impressed.)',
              tip: '"Me pones…" + "porfa" is how people actually order in Spain.',
              next: 'weekend'
            },
            {
              label: 'Order politely',
              say: 'Buenos días. Quisiera un café con hielo, por favor.',
              reply: 'Correcto, pero suenas como un audiolibro. En un bar se dice "me pones un café". (Correct, but you sound like an audiobook. At a bar you say “me pones un café”.)',
              tip: '"Quisiera" is fine but stiff. "Me pones…" sounds natural at a bar.',
              stiff: true,
              next: 'weekend'
            },
            {
              label: 'Ask what she orders',
              say: '¿Y tú qué pides, Lily?',
              reply: 'Un café solo. Negro, como mi alma. (A black coffee. Black, like my soul.)',
              tip: '"¿Y tú?" bounces a question back and keeps a chat going.',
              next: 'weekend'
            }
          ]
        },
        weekend: {
          line: 'Bueno. ¿Qué haces este finde? (Anyway. What are you doing this weekend?)',
          options: [
            {
              label: 'Invite her for tapas',
              say: '¿Salimos de tapeo el sábado?',
              reply: '¿Tapeo? Pensaba quedarme en casa escuchando indie… pero vale. (Tapas? I was going to stay home listening to indie… but fine.)',
              tip: '"Ir de tapeo" = going out for tapas, bar to bar. "Finde" = weekend.',
              next: 'where'
            },
            {
              label: 'Say you\'re staying in',
              say: 'Nada especial, me quedo en casa.',
              reply: 'Por fin alguien que me entiende. Plan perfecto. (Finally, someone who gets me. Perfect plan.)',
              tip: '"Me quedo en casa" = I\'m staying in.',
              next: 'music'
            },
            {
              label: 'Ask about her plans',
              say: 'No sé todavía. ¿Y tú, qué planes tienes?',
              reply: 'Mirar al techo. Es mi hobby. (Stare at the ceiling. It\'s my hobby.)',
              next: 'music'
            }
          ]
        },
        where: {
          line: '¿Y a dónde vamos? Yo no conozco nada por aquí. (So where do we go? I don\'t know anywhere around here.)',
          options: [
            {
              label: 'Suggest La Latina',
              say: 'Vamos a La Latina, hay mil bares.',
              reply: 'La Latina un sábado… cuánta gente. Pero vale, sobreviviré. (La Latina on a Saturday… so many people. But fine, I\'ll survive.)',
              tip: '"Vamos a…" suggests a plan: let\'s go to…',
              next: 'bye'
            },
            {
              label: 'Let her choose',
              say: 'Me da igual, elige tú.',
              reply: 'Vale. Elijo un bar oscuro y tranquilo. (Okay. I pick a dark, quiet bar.)',
              tip: '"Me da igual" = I don\'t mind, whatever works.',
              next: 'bye'
            }
          ]
        },
        music: {
          line: '¿Y qué música escuchas? Y no digas reguetón. (And what music do you listen to? And don\'t say reggaeton.)',
          options: [
            {
              label: 'Admit you love reggaeton',
              say: 'Pues… me flipa el reguetón.',
              reply: 'Te pedí una cosa. Una. (I asked you for one thing. One.)',
              tip: '"Me flipa" = I love it. Very Spain.',
              next: 'bye'
            },
            {
              label: 'Say indie rock',
              say: 'Indie rock, como tú.',
              reply: 'Vale. Ahora sí podemos ser amigos. (Okay. Now we can be friends.)',
              next: 'bye'
            }
          ]
        },
        bye: {
          line: 'Bueno, me tengo que ir. Hablas mejor de lo que pensaba. (Well, I have to go. You speak better than I expected.)',
          options: [
            {
              label: 'Say bye casually',
              say: '¡Venga, hasta luego!',
              reply: 'Chao. (Bye.)',
              tip: '"Venga" wraps up a chat naturally in Spain.'
            },
            {
              label: 'Thank her',
              say: '¡Gracias, Lily! Nos vemos.',
              reply: '¿Ves? Ni tan mal. Chao. (See? Not bad at all. Bye.)',
              tip: '"Nos vemos" = see you around.'
            }
          ]
        }
      }
    }
  },
  {
    code: 'JA',
    name: 'Japanese',
    speechLang: 'ja-JP',
    voicePreview: 'はじめまして！よろしくね。',
    lily: {
      repeat: { say: 'もう一回、ゆっくり言って？ (Mō ikkai, yukkuri itte?)', reply: 'いいよ。ゆっくりね。 (Sure. Slowly.)' },
      start: 'casual',
      nodes: {
        casual: {
          line: 'やっほー。教科書の日本語って、ちょっとかたいよね。今日はタメ口で話そう？ (Hey. Textbook Japanese is kind of stiff, right? Let\'s talk casually today?)',
          options: [
            {
              label: 'Agree casually',
              say: 'うん、いいよ！ (Un, ii yo!)',
              reply: 'お、いい感じ。じゃあ始めよう。 (Oh, nice. Let\'s start, then.)',
              tip: '"うん" is the casual yes; "はい" is the polite one.',
              next: 'konbini'
            },
            {
              label: 'Agree politely',
              say: 'はい、よろしくお願いいたします。 (Hai, yoroshiku onegai itashimasu.)',
              reply: 'かたっ！面接じゃないんだから。「うん」でいいよ。 (So stiff! It\'s not a job interview. Just say “un”.)',
              tip: '"よろしくお願いいたします" is very formal. With friends: "よろしくね".',
              stiff: true,
              next: 'konbini'
            }
          ]
        },
        konbini: {
          line: 'ちょっとコンビニ行くけど、何かいる？ (I\'m popping to the konbini. Need anything?)',
          options: [
            {
              label: 'Ask for melon pan',
              say: 'メロンパン買ってきて！ (Meronpan katte kite!)',
              reply: 'メロンパン？…私もそれ好き。二つ買うね。 (Melon pan? …I like that too. I\'ll get two.)',
              tip: '〜てきて = go do ~ and come back. 買ってきて = go buy it for me.',
              next: 'weekend'
            },
            {
              label: 'Say no thanks',
              say: 'ううん、大丈夫。ありがとう。 (Uun, daijōbu. Arigatō.)',
              reply: 'りょーかい。 (Got it.)',
              tip: '"大丈夫" doubles as a soft "no thanks".',
              next: 'weekend'
            },
            {
              label: 'Offer to come along',
              say: '一緒に行こうか？ (Issho ni ikō ka?)',
              reply: 'いや、一人で行く。人混み苦手だから。 (Nah, I\'ll go alone. I\'m not great with crowds.)',
              tip: '〜ようか = "shall I / shall we…?", a casual offer.',
              next: 'weekend'
            }
          ]
        },
        weekend: {
          line: '週末、何してる？ (What are you up to this weekend?)',
          options: [
            {
              label: 'Going to Harajuku',
              say: '原宿に行くよ！めっちゃ楽しみ！ (Harajuku ni iku yo! Meccha tanoshimi!)',
              reply: '原宿…人多すぎ。でも「めっちゃ楽しみ」は自然だね。 (Harajuku… way too many people. But “meccha tanoshimi” sounds natural.)',
              tip: 'めっちゃ = super. Casual, and used everywhere now.',
              next: 'tickets'
            },
            {
              label: 'Lazing around at home',
              say: '家でゴロゴロするつもり。 (Ie de gorogoro suru tsumori.)',
              reply: 'ゴロゴロ…最高の予定。わかってるね。 (Lazing around… the best plan. You get it.)',
              tip: 'ゴロゴロ = lazing around. Japanese loves sound words.',
              next: 'tickets'
            }
          ]
        },
        tickets: {
          line: 'ところで、昨日ライブのチケット当たったんだ。 (By the way, I won concert tickets yesterday.)',
          options: [
            {
              label: 'React: "for real?!"',
              say: 'えっ、マジで？すごいじゃん！ (E, maji de? Sugoi jan!)',
              reply: 'マジ。…一枚余ってるけど、来る？ (For real. …I have a spare one. Wanna come?)',
              tip: 'マジで？= seriously?! The go-to casual reaction.',
              next: 'bye'
            },
            {
              label: 'Congratulate her',
              say: 'それはおめでとうございます。 (Sore wa omedetō gozaimasu.)',
              reply: 'ありがとう…でも友達だし、「マジで？」でいいよ。 (Thanks… but we\'re friends. “Maji de?” is fine.)',
              tip: '"おめでとうございます" is polite. Friends just say "おめでとう!" or "マジで?"',
              stiff: true,
              next: 'bye'
            }
          ]
        },
        bye: {
          line: 'じゃ、そろそろ行くね。 (Okay, I should get going.)',
          options: [
            {
              label: 'Say see you',
              say: 'うん、またね！ (Un, mata ne!)',
              reply: 'ばいばい。 (Bye-bye.)',
              tip: 'またね = see you. The casual goodbye between friends.'
            },
            {
              label: 'Say it was fun',
              say: 'ありがとう、楽しかった！ (Arigatō, tanoshikatta!)',
              reply: 'うん、私も…ちょっとだけ。 (Yeah, me too… a little.)',
              tip: '楽しかった = that was fun (past of 楽しい).'
            }
          ]
        }
      }
    }
  },
  {
    code: 'ZH',
    name: 'Chinese',
    speechLang: 'zh-CN',
    voicePreview: '你好！很高兴认识你。',
    lily: {
      repeat: { say: '可以再说一遍吗？慢一点儿。 (Kěyǐ zài shuō yí biàn ma? Màn yìdiǎnr. | Can you say it again? A bit slower.)', reply: '好，慢一点儿。 (Hǎo, màn yìdiǎnr. | Okay, a bit slower.)' },
      start: 'boba',
      nodes: {
        boba: {
          line: '你好。我们在奶茶店，你要喝什么？ (Nǐ hǎo. Wǒmen zài nǎichá diàn, nǐ yào hē shénme? | Hi. We\'re at a boba shop. What are you getting?)',
          options: [
            {
              label: 'Order with all four tones',
              say: '老板，我要一杯少冰半糖的珍珠奶茶！ (Lǎobǎn, wǒ yào yì bēi shǎo bīng bàn táng de zhēnzhū nǎichá! | Boss, a pearl milk tea, less ice, half sugar!)',
              reply: '少冰半糖，声调都对。你好像本地人。 (Shǎo bīng bàn táng, shēngdiào dōu duì. Nǐ hǎoxiàng běndì rén. | Less ice, half sugar. Every tone right. You sound like a local.)',
              tip: 'shǎo bīng bàn táng runs 3rd → 1st → 4th → 2nd tone.',
              next: 'taste'
            },
            {
              label: 'Ask what she recommends',
              say: '你推荐什么？ (Nǐ tuījiàn shénme? | What do you recommend?)',
              reply: '我只喝黑咖啡。不过这家的乌龙奶茶还行。 (Wǒ zhǐ hē hēi kāfēi. Búguò zhè jiā de wūlóng nǎichá hái xíng. | I only drink black coffee. But their oolong milk tea is okay.)',
              tip: '推荐 (tuījiàn) = recommend. Handy anywhere.',
              next: 'taste'
            },
            {
              label: 'Just order water',
              say: '我要一杯水。 (Wǒ yào yì bēi shuǐ. | One water, please.)',
              reply: '在奶茶店喝水？好吧，你很特别。 (Zài nǎichá diàn hē shuǐ? Hǎo ba, nǐ hěn tèbié. | Water at a boba shop? Okay, you\'re one of a kind.)',
              tip: '一 becomes 4th tone (yì) before 1st, 2nd and 3rd tones: yì bēi.',
              next: 'taste'
            }
          ]
        },
        taste: {
          line: '怎么样？好喝吗？ (Zěnmeyàng? Hǎo hē ma? | So? Is it good?)',
          options: [
            {
              label: 'Call it iconic',
              say: '真的绝绝子！ (Zhēn de juéjuézǐ! | Seriously iconic!)',
              reply: '绝绝子？你小红书刷太多了。 (Juéjuézǐ? Nǐ Xiǎohóngshū shuā tài duō le. | Juéjuézǐ? You scroll Xiaohongshu way too much.)',
              tip: '绝绝子 (juéjuézǐ) = absolutely iconic. Internet slang.',
              next: 'weekend'
            },
            {
              label: 'Say it\'s too sweet',
              say: '有点儿太甜了。 (Yǒudiǎnr tài tián le. | It\'s a bit too sweet.)',
              reply: '对吧？所以我只喝咖啡。 (Duì ba? Suǒyǐ wǒ zhǐ hē kāfēi. | Right? That\'s why I only drink coffee.)',
              tip: '有点儿 + adjective = a bit too…, a gentle complaint.',
              next: 'weekend'
            }
          ]
        },
        weekend: {
          line: '对了，你周末有空吗？ (Duì le, nǐ zhōumò yǒu kòng ma? | Oh right, are you free this weekend?)',
          options: [
            {
              label: 'Suggest going shopping',
              say: '有空！我们一起去逛街吧。 (Yǒu kòng! Wǒmen yìqǐ qù guàngjiē ba. | I\'m free! Let\'s go shopping together.)',
              reply: '逛街？人太多了。不过可以，看在你声调的份上。 (Guàngjiē? Rén tài duō le. Búguò kěyǐ, kàn zài nǐ shēngdiào de fèn shang. | Shopping? Too many people. But fine, for the sake of your tones.)',
              tip: '吧 (ba) at the end turns a statement into "let\'s…".',
              next: 'bye'
            },
            {
              label: 'Say you\'re busy',
              say: '不好意思，我周末要上课。 (Bù hǎoyìsi, wǒ zhōumò yào shàngkè. | Sorry, I have class this weekend.)',
              reply: '没事。我本来也想在家听音乐。 (Méi shì. Wǒ běnlái yě xiǎng zài jiā tīng yīnyuè. | No worries. I wanted to stay home with music anyway.)',
              tip: '不好意思 = sorry, excuse me. Softer than 对不起.',
              next: 'bye'
            }
          ]
        },
        bye: {
          line: '好啦，我得走了。你的中文比我想的好。 (Hǎo la, wǒ děi zǒu le. Nǐ de Zhōngwén bǐ wǒ xiǎng de hǎo. | Okay, I have to go. Your Chinese is better than I thought.)',
          options: [
            {
              label: 'Be modest',
              say: '哪里哪里，还差得远呢。 (Nǎlǐ nǎlǐ, hái chà de yuǎn ne. | Oh, not at all. I still have a long way to go.)',
              reply: '哪里哪里，很地道。拜拜。 (Nǎlǐ nǎlǐ, hěn dìdao. Bàibài. | “Nǎlǐ nǎlǐ”, very authentic. Bye.)',
              tip: '哪里哪里 = oh, not at all. The modest reply to a compliment.'
            },
            {
              label: 'Just say thanks',
              say: '谢谢！拜拜，下次见！ (Xièxie! Bàibài, xiàcì jiàn! | Thanks! Bye, see you next time!)',
              reply: '嗯，下次见。 (Èn, xiàcì jiàn. | Mm, see you next time.)',
              tip: '下次见 = see you next time.'
            }
          ]
        }
      }
    }
  }
];

/* ==========================================================================
   SMALL UI PIECES
   ========================================================================== */
const STYLES = `
  /* Fallback for bracket-sized utility classes (works with or without Tailwind JIT) */
.bottom-\\[330px\\]{bottom:330px}
.gap-\\[2px\\]{gap:2px}
.gap-\\[3px\\]{gap:3px}
.h-\\[100px\\]{height:100px}
.h-\\[150px\\]{height:150px}
.h-\\[22px\\]{height:22px}
.h-\\[30px\\]{height:30px}
.h-\\[34px\\]{height:34px}
.h-\\[400px\\]{height:400px}
.h-\\[48px\\]{height:48px}
.h-\\[50px\\]{height:50px}
.h-\\[52px\\]{height:52px}
.h-\\[54px\\]{height:54px}
.h-\\[5px\\]{height:5px}
.h-\\[72px\\]{height:72px}
.h-\\[76px\\]{height:76px}
@media (min-width:1024px){.lg\\:w-\\[380px\\]{width:380px}}
.max-w-\\[280px\\]{max-width:280px}
.max-w-\\[390px\\]{max-width:390px}
.max-w-\\[86\\%\\]{max-width:86%}
.mt-\\[110px\\]{margin-top:110px}
.mt-\\[140px\\]{margin-top:140px}
.mt-\\[1px\\]{margin-top:1px}
.p-\\[11px\\]{padding:11px}
.pt-\\[54px\\]{padding-top:54px}
.pt-\\[58px\\]{padding-top:58px}
.py-\\[1px\\]{padding-top:1px;padding-bottom:1px}
.rounded-\\[32px\\]{border-radius:32px}
.rounded-\\[40px\\]{border-radius:40px}
.rounded-\\[46px\\]{border-radius:46px}
.rounded-\\[56px\\]{border-radius:56px}
.rounded-t-\\[28px\\]{border-top-left-radius:28px;border-top-right-radius:28px}
.text-\\[10px\\]{font-size:10px}
.text-\\[11px\\]{font-size:11px}
.text-\\[12px\\]{font-size:12px}
.text-\\[13px\\]{font-size:13px}
.text-\\[14px\\]{font-size:14px}
.text-\\[15px\\]{font-size:15px}
.text-\\[16px\\]{font-size:16px}
.text-\\[17px\\]{font-size:17px}
.text-\\[18px\\]{font-size:18px}
.text-\\[19px\\]{font-size:19px}
.text-\\[20px\\]{font-size:20px}
.text-\\[22px\\]{font-size:22px}
.text-\\[24px\\]{font-size:24px}
.text-\\[26px\\]{font-size:26px}
.text-\\[28px\\]{font-size:28px}
.text-\\[30px\\]{font-size:30px}
.top-\\[11px\\]{top:11px}
.top-\\[3px\\]{top:3px}
.top-\\[58px\\]{top:58px}
.top-\\[96px\\]{top:96px}
.tracking-\\[0\\.2em\\]{letter-spacing:0.2em}
.w-\\[120px\\]{width:120px}
.w-\\[134px\\]{width:134px}
.w-\\[22px\\]{width:22px}
.w-\\[3px\\]{width:3px}
.w-\\[52px\\]{width:52px}
.w-\\[54px\\]{width:54px}
.w-\\[64px\\]{width:64px}
.w-\\[72px\\]{width:72px}
.w-\\[76px\\]{width:76px}
.w-\\[88px\\]{width:88px}
.z-\\[60\\]{z-index:60}
.z-\\[70\\]{z-index:70}
  @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap');
  .duo-font { font-family: 'Nunito', 'DIN Next Rounded', ui-rounded, system-ui, sans-serif; }
  .duo-btn {
    border-radius: 16px; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.06em; transition: transform .08s ease, box-shadow .08s ease, filter .15s ease;
    user-select: none;
  }
  @media (hover: hover) and (pointer: fine) { .duo-btn:hover:not(:disabled) { filter: brightness(1.05); } }
  .duo-btn:active:not(:disabled) { transform: translateY(4px); box-shadow: 0 0 0 0 transparent !important; }
  .duo-btn:disabled { cursor: default; filter: none; }
  .duo-green  { background: ${C.feather}; color: #fff; box-shadow: 0 4px 0 ${C.featherDark}; }
  .duo-blue   { background: ${C.macaw};   color: #fff; box-shadow: 0 4px 0 ${C.macawDark}; }
  .duo-purple { background: ${C.beetle};  color: #fff; box-shadow: 0 4px 0 ${C.beetleDark}; }
  .duo-red    { background: ${C.cardinal};color: #fff; box-shadow: 0 4px 0 ${C.cardinalDark}; }
  .duo-white  { background: #fff; color: ${C.macaw}; border: 2px solid ${C.swan}; box-shadow: 0 4px 0 ${C.swan}; }
  .duo-ghost-dark { background: transparent; color: #fff; border: 2px solid ${C.nightBorder}; box-shadow: 0 4px 0 ${C.nightBorder}; }
  .duo-disabled { background: ${C.swan}; color: ${C.hare}; box-shadow: 0 4px 0 #CECECE; }
  .duo-card {
    background: #fff; border: 2px solid ${C.swan}; border-radius: 16px; box-shadow: 0 4px 0 ${C.swan};
  }
  .duo-card-press { transition: transform .08s ease, box-shadow .08s ease; cursor: pointer; }
  /* Press the card only when the press isn't on its own button (that button presses itself) */
  .duo-card-press:active:not(:has(button:active)) { transform: translateY(4px); box-shadow: 0 0 0 0 transparent; }
  .reply-option { transition: background-color .2s ease, opacity .2s ease, transform .1s ease-out, box-shadow .1s ease-out; }
  .reply-option:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 0 0 transparent !important; }
  @media (hover: hover) and (pointer: fine) { .reply-option:hover:not(:disabled) { background-color: #F7F7F7 !important; } }
  .duo-chip { transition: transform .08s ease, box-shadow .08s ease, color .15s ease; }
  .duo-chip:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 0 0 0 transparent !important; }
  .duo-tooltip { position: relative; }
  .duo-tooltip::after {
    content: ''; position: absolute; left: 50%; bottom: -8px; width: 12px; height: 12px; background: #fff;
    border-right: 2px solid ${C.swan}; border-bottom: 2px solid ${C.swan}; transform: translateX(-50%) rotate(45deg); border-bottom-right-radius: 3px;
  }
  .no-scrollbar::-webkit-scrollbar { display: none; }
  .no-scrollbar { scrollbar-width: none; }

  @keyframes duoTalk { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
  .duo-talk { animation: duoTalk .45s ease-in-out infinite; transform-box: fill-box; }
  .avatar-talk { animation: duoTalk .45s ease-in-out infinite; }
  .avatar-choice { transition: transform 160ms cubic-bezier(.23,1,.32,1), border-color 200ms ease, box-shadow 200ms ease; }
  .avatar-choice:active { transform: scale(.94); }
  @keyframes popIn { from { transform: scale(.94); opacity: 0 } to { transform: scale(1); opacity: 1 } }
  .pop-in { animation: popIn .22s cubic-bezier(.23,1,.32,1) both; }
  @keyframes slideUp { from { transform: translateY(100%) } to { transform: translateY(0) } }
  .slide-up { animation: slideUp .4s cubic-bezier(.32,.72,0,1) both; }
  @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
  .fade-in { animation: fadeIn .2s ease-out both; }
  @keyframes riseIn { from { transform: translateY(8px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
  .rise-in { animation: riseIn .26s cubic-bezier(.23,1,.32,1) both; }
  @keyframes ring { 0% { transform: scale(.85); opacity: .55 } 100% { transform: scale(1.9); opacity: 0 } }
  .ring-pulse { animation: ring 1.8s ease-out infinite; }
  @keyframes floaty { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
  .floaty { animation: floaty 2.2s ease-in-out infinite; }
  @keyframes eq { 0%,100% { transform: scaleY(.35) } 50% { transform: scaleY(1) } }
  .eq-bar { transform-origin: bottom; animation: eq .7s ease-in-out infinite; }
  @keyframes dots { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
  .dot { animation: dots 1.2s infinite; }
  @keyframes speakRing { 0% { transform: scale(.92); opacity: .9 } 100% { transform: scale(1.25); opacity: 0 } }
  .speak-ring { animation: speakRing 1s ease-out infinite; }
  @keyframes twinkle { 0%,100% { opacity: 1 } 50% { opacity: .35 } }
  .twinkle { animation: twinkle 1.6s ease-in-out infinite; }
  @keyframes flicker { 0% { transform: scaleY(1) } 100% { transform: scaleY(.82) skewX(3deg) } }
  .flicker { animation: flicker .35s ease-in-out infinite alternate; transform-origin: 360px 76px; }
  .super-grad { background: linear-gradient(100deg, #26F4C0 0%, #2B9BFF 38%, #A960FF 70%, #FF6BD6 100%); }
  .super-text { background: linear-gradient(100deg, #26F4C0 0%, #2B9BFF 38%, #A960FF 70%, #FF6BD6 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .super-chip { font-size: 10px; font-weight: 900; letter-spacing: .08em; color: #fff; padding: 2px 7px; border-radius: 8px; background: linear-gradient(100deg, #2B9BFF, #A960FF 60%, #FF6BD6); }
  .duo-super { color: #fff; background: linear-gradient(100deg, #2B9BFF 0%, #A960FF 60%, #FF6BD6 100%); box-shadow: 0 4px 0 #6A3FC4; }

  @media (prefers-reduced-motion: reduce) {
    .pop-in, .rise-in, .slide-up { animation-name: fadeIn; }
    .duo-talk, .avatar-talk, .floaty, .ring-pulse, .speak-ring, .twinkle, .flicker, .eq-bar, .animate-ping { animation: none !important; }
    .duo-btn, .duo-card-press, .duo-chip { transition-property: filter, color, background-color; }
    .avatar-choice:active { transform: none; }
    .reply-option:active:not(:disabled) { transform: none; }
  }
`;

const Toggle = ({ on, onChange, label }) => (
  <button
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={() => onChange(!on)}
    className="relative w-[52px] h-[30px] rounded-full transition-colors duration-200 shrink-0"
    style={{ background: on ? C.feather : C.swan }}
  >
    <span
      className="absolute top-[3px] left-[3px] w-6 h-6 rounded-full bg-white"
      style={{
        transform: `translateX(${on ? 22 : 0}px)`,
        transition: 'transform .2s cubic-bezier(.23,1,.32,1)',
        boxShadow: '0 2px 0 rgba(0,0,0,.12)'
      }}
    />
  </button>
);

const IconTile = ({ icon: Icon, bg, fg, size = 44 }) => (
  <div
    className="rounded-2xl flex items-center justify-center shrink-0"
    style={{ width: size, height: size, background: bg }}
  >
    <Icon className="w-[22px] h-[22px]" style={{ color: fg }} strokeWidth={2.5} />
  </div>
);

const EqBars = ({ active, color = C.feather }) => (
  <span className="flex items-end gap-[2px] h-3">
    {[0, 1, 2, 3].map((i) => (
      <span
        key={i}
        className={`w-[3px] h-3 rounded-full ${active ? 'eq-bar' : ''}`}
        style={{
          background: color,
          animationDelay: `${i * 0.12}s`,
          transform: active ? undefined : 'scaleY(.3)',
          transformOrigin: 'bottom'
        }}
      />
    ))}
  </span>
);

/* ==========================================================================
   CONNECT ROOMS (Super) — a cozy living room you walk around in.
   Get close to someone → Say hi. Groups form, merge and break up freely.
   ========================================================================== */
const LANGS = {
  ES: { name: 'Spanish' },
  JA: { name: 'Japanese' },
  ZH: { name: 'Chinese' },
  EN: { name: 'English' },
  KO: { name: 'Korean' },
  FR: { name: 'French' },
  HI: { name: 'Hindi' }
};

const LEVELS = [
  { id: 'beginner', label: 'Beginner', sub: 'I know the basics', color: C.feather, bars: 1 },
  { id: 'intermediate', label: 'Intermediate', sub: 'I can hold a simple chat', color: C.macaw, bars: 2 },
  { id: 'advanced', label: 'Advanced', sub: 'I can talk about most things', color: C.beetle, bars: 3 }
];

const ROSTER = [
  { id: 'maya', name: 'Maya', preset: 0, ring: '#FFC800', native: 'ES', learning: { EN: 'intermediate' } },
  { id: 'mateo', name: 'Mateo', preset: 1, ring: '#58CC02', native: 'ES', learning: { EN: 'beginner', ZH: 'beginner' } },
  { id: 'diego', name: 'Diego', preset: 7, ring: '#1CB0F6', native: 'ES', learning: { JA: 'intermediate' } },
  { id: 'kenji', name: 'Kenji', preset: 5, ring: '#58CC02', native: 'JA', learning: { ES: 'intermediate', EN: 'advanced' } },
  { id: 'sora', name: 'Sora', preset: 4, ring: '#FF86D0', native: 'JA', learning: { ZH: 'beginner' } },
  { id: 'lin', name: 'Lin', preset: 3, ring: '#CE82FF', native: 'ZH', learning: { ES: 'beginner', EN: 'advanced' } },
  { id: 'amara', name: 'Amara', preset: 2, ring: '#FF9600', native: 'EN', learning: { ES: 'advanced', JA: 'beginner' } },
  { id: 'margot', name: 'Margot', preset: 6, ring: '#2B70C9', native: 'FR', learning: { ES: 'beginner', ZH: 'intermediate' } },
  { id: 'priya', name: 'Priya', preset: 8, ring: '#1CB0F6', native: 'EN', learning: { JA: 'intermediate', ES: 'beginner', ZH: 'beginner' } },
  { id: 'jun', name: 'Jun', preset: 9, ring: '#FFC800', native: 'KO', learning: { ZH: 'advanced', ES: 'intermediate', JA: 'advanced' } }
];

const ROOM_LINES = {
  ES: {
    chat: [
      '¿Alguien ha visto la nueva serie de Netflix? (Has anyone seen the new Netflix show?)',
      'Este mes estoy aprendiendo a cocinar paella. (This month I\'m learning to cook paella.)',
      '¡Qué salón tan acogedor! Me encanta la chimenea. (What a cozy living room! I love the fireplace.)',
      'Perdón, ¿puedes repetirlo más despacio? (Sorry, can you repeat that more slowly?)',
      'En mi ciudad hace muchísimo calor ahora. (It\'s really hot in my city right now.)',
      '¿Cuánto tiempo llevas estudiando español? (How long have you been studying Spanish?)',
      'La verdad, el subjuntivo me cuesta mucho. (Honestly, the subjunctive is really hard for me.)',
      'Mañana tengo un examen, ¡deseadme suerte! (I have an exam tomorrow, wish me luck!)',
      '¿Qué música estáis escuchando últimamente? (What music have you all been listening to?)'
    ],
    teach: [
      'Oye, ¿cómo se dice "sobremesa" en inglés? (Hey, how do you say "sobremesa" in English?)',
      '¿"I\'m down" significa que estoy triste? (Does "I\'m down" mean I\'m sad?)'
    ],
    greet: ['¡Hola! Bienvenido, únete a nosotros. (Hi! Welcome, join us.)', '¡Hey! ¿De dónde eres? (Hey! Where are you from?)'],
    me: [
      { label: 'Introduce yourself', say: '¡Hola a todos! Soy Sarah, estudio en Los Ángeles. (Hi everyone! I\'m Sarah, I study in LA.)' },
      { label: 'Ask about weekends', say: '¿Qué soléis hacer los fines de semana? (What do you usually do on weekends?)' },
      { label: 'Ask to slow down', say: '¿Podéis hablar un poco más despacio, porfa? (Could you speak a bit slower, please?)' },
      { label: 'Help with English', say: 'En inglés diríamos "lingering at the table". (In English we\'d say "lingering at the table".)' }
    ]
  },
  JA: {
    chat: [
      '最近なにか面白いドラマ見た？ (Seen any good dramas lately?)',
      '週末は友達とカラオケに行ったよ。 (I went to karaoke with friends this weekend.)',
      'このリビング、めっちゃ落ち着くね。 (This living room is so relaxing.)',
      'ごめん、もう一回ゆっくり言ってくれる？ (Sorry, can you say it again slowly?)',
      '敬語がまだ難しいなあ。 (Keigo is still hard for me.)',
      '日本語を勉強してどれくらい？ (How long have you studied Japanese?)',
      '来月、京都に旅行するんだ。 (I\'m traveling to Kyoto next month.)'
    ],
    teach: ['「いただきます」って英語でなんて言うの？ (How do you say "itadakimasu" in English?)', '"No worries" ってどういう意味？ (What does "no worries" mean?)'],
    greet: ['あ、いらっしゃい！一緒に話そう！ (Oh, welcome! Let\'s talk!)', 'はじめまして！どこから来たの？ (Nice to meet you! Where are you from?)'],
    me: [
      { label: 'Introduce yourself', say: 'みなさん、こんにちは！サラです。 (Hi everyone! I\'m Sarah.)' },
      { label: 'Ask about weekends', say: '週末はいつも何してる？ (What do you usually do on weekends?)' },
      { label: 'Ask to slow down', say: 'もう少しゆっくり話してもらえる？ (Could you speak a little slower?)' },
      { label: 'Help with English', say: '英語だと "Let\'s eat!" って感じかな。 (In English it\'s like "Let\'s eat!")' }
    ]
  },
  ZH: {
    chat: [
      '你最近在看什么剧？ (What show are you watching lately?)',
      '我周末去吃了火锅，超好吃！ (I had hotpot this weekend, so good!)',
      '这个客厅好温馨啊。 (This living room is so cozy.)',
      '不好意思，你可以说慢一点吗？ (Sorry, could you speak a bit slower?)',
      '声调对我来说还是很难。 (Tones are still hard for me.)',
      '你学中文多久了？ (How long have you studied Chinese?)',
      '下个月我要去上海玩。 (I\'m visiting Shanghai next month.)'
    ],
    teach: ['"加油"用英文怎么说？ (How do you say "jiāyóu" in English?)', '"Hang out" 是什么意思？ (What does "hang out" mean?)'],
    greet: ['欢迎欢迎！快来一起聊天！ (Welcome! Come chat with us!)', '你好！你是哪里人？ (Hi! Where are you from?)'],
    me: [
      { label: 'Introduce yourself', say: '大家好！我是Sarah，在洛杉矶上学。 (Hi everyone! I\'m Sarah, I study in LA.)' },
      { label: 'Ask about weekends', say: '你们周末一般做什么？ (What do you usually do on weekends?)' },
      { label: 'Ask to slow down', say: '可以说慢一点吗？ (Could you speak a bit slower?)' },
      { label: 'Help with English', say: '英文可以说 "You got this!" (In English you can say "You got this!")' }
    ]
  }
};

// --- World geometry (top-down, in px) ---------------------------------------
const WORLD_W = 720;
const WORLD_H = 1000;
const VIEW_W = 368;
const VIEW_H = 822;
const NEAR_R = 84; // close enough to start talking
const LEAVE_R = 170; // walk this far from a conversation and you leave it
const PLAYER_SPEED = 160;
const NPC_SPEED = 72;

const OBSTACLES = [
  { x: 0, y: 0, w: 720, h: 30 },
  { x: 0, y: 0, w: 30, h: 1000 },
  { x: 690, y: 0, w: 30, h: 1000 },
  { x: 0, y: 970, w: 330, h: 30 },
  { x: 410, y: 970, w: 310, h: 30 },
  { x: 296, y: 30, w: 128, h: 50 }, // fireplace
  { x: 196, y: 394, w: 328, h: 54 }, // sofa
  { x: 300, y: 248, w: 120, h: 56 }, // coffee table
  { x: 98, y: 202, w: 68, h: 68 }, // armchair L
  { x: 554, y: 202, w: 68, h: 68 }, // armchair R
  { x: 640, y: 470, w: 50, h: 210 }, // bookshelf
  { x: 30, y: 560, w: 50, h: 300 }, // kitchen counter
  { x: 124, y: 704, w: 112, h: 112 }, // kitchen table
  { x: 42, y: 42, w: 40, h: 40 }, // plants
  { x: 638, y: 42, w: 40, h: 40 },
  { x: 638, y: 916, w: 40, h: 40 },
  { x: 92, y: 112, w: 28, h: 28 } // floor lamp
];

const blocked = (x, y, r = 15) => {
  if (x < r || y < r || x > WORLD_W - r || y > WORLD_H - r) return true;
  return OBSTACLES.some((o) => x > o.x - r && x < o.x + o.w + r && y > o.y - r && y < o.y + o.h + r);
};
const randomOpenPoint = () => {
  for (let i = 0; i < 40; i++) {
    const x = 70 + Math.random() * 580;
    const y = 110 + Math.random() * 820;
    if (!blocked(x, y, 28)) return { x, y };
  }
  return { x: 470, y: 640 };
};
const tryMove = (o, dx, dy) => {
  if (!blocked(o.x + dx, o.y + dy)) {
    o.x += dx;
    o.y += dy;
    return true;
  }
  if (Math.abs(dx) > 0.01 && !blocked(o.x + dx, o.y)) {
    o.x += dx;
    return true;
  }
  if (Math.abs(dy) > 0.01 && !blocked(o.x, o.y + dy)) {
    o.y += dy;
    return true;
  }
  return false;
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// --- Pathfinding (A* on a 20px grid) so walking routes around furniture -------
const CELL = 20;
const GW = Math.ceil(WORLD_W / CELL);
const GH = Math.ceil(WORLD_H / CELL);
let GRID = null;
const getGrid = () => {
  if (GRID) return GRID;
  GRID = new Uint8Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) GRID[y * GW + x] = blocked(x * CELL + CELL / 2, y * CELL + CELL / 2, 16) ? 1 : 0;
  return GRID;
};
const clearLine = (a, b) => {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.ceil(d / 8);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (blocked(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 15)) return false;
  }
  return true;
};
const findPath = (from, to) => {
  if (clearLine(from, to)) return [to];
  const grid = getGrid();
  const cellOf = (pt) => [Math.max(0, Math.min(GW - 1, Math.floor(pt.x / CELL))), Math.max(0, Math.min(GH - 1, Math.floor(pt.y / CELL)))];
  let [sx, sy] = cellOf(from);
  let [tx, ty] = cellOf(to);
  // snap the goal to the nearest walkable cell
  if (grid[ty * GW + tx]) {
    let best = null;
    for (let r = 1; r < 8 && !best; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = tx + dx;
          const y = ty + dy;
          if (x >= 0 && y >= 0 && x < GW && y < GH && !grid[y * GW + x]) {
            const dd = dx * dx + dy * dy;
            if (!best || dd < best.dd) best = { x, y, dd };
          }
        }
    if (!best) return [];
    tx = best.x;
    ty = best.y;
    to = { x: tx * CELL + CELL / 2, y: ty * CELL + CELL / 2 };
  }
  const start = sy * GW + sx;
  const goal = ty * GW + tx;
  const g = new Float32Array(GW * GH).fill(Infinity);
  const came = new Int32Array(GW * GH).fill(-1);
  const open = [start];
  const inOpen = new Uint8Array(GW * GH);
  g[start] = 0;
  inOpen[start] = 1;
  const h = (i) => Math.hypot((i % GW) - tx, Math.floor(i / GW) - ty);
  let found = false;
  let guard = 0;
  while (open.length && guard++ < 6000) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (g[open[i]] + h(open[i]) < g[open[bi]] + h(open[bi])) bi = i;
    const cur = open.splice(bi, 1)[0];
    inOpen[cur] = 0;
    if (cur === goal) {
      found = true;
      break;
    }
    const cx = cur % GW;
    const cy = Math.floor(cur / GW);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        const ni = ny * GW + nx;
        if (grid[ni] && ni !== start) continue;
        if (dx && dy && (grid[cy * GW + nx] || grid[ny * GW + cx])) continue;
        const ng = g[cur] + (dx && dy ? 1.414 : 1);
        if (ng < g[ni]) {
          g[ni] = ng;
          came[ni] = cur;
          if (!inOpen[ni]) {
            open.push(ni);
            inOpen[ni] = 1;
          }
        }
      }
  }
  if (!found) return [];
  const cells = [];
  for (let c = goal; c !== -1 && c !== start; c = came[c]) cells.unshift({ x: (c % GW) * CELL + CELL / 2, y: Math.floor(c / GW) * CELL + CELL / 2 });
  cells[cells.length - 1] = to;
  // string-pull: skip waypoints we can see past
  const out = [];
  let anchor = from;
  let i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && !clearLine(anchor, cells[j])) j--;
    out.push(cells[j]);
    anchor = cells[j];
    i = j + 1;
  }
  return out;
};
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// --- Static room art ---------------------------------------------------------
const RoomArt = React.memo(function RoomArt() {
  const plant = (cx, cy) => (
    <g>
      <circle cx={cx} cy={cy + 4} r="18" fill="#C46A3A" />
      <circle cx={cx} cy={cy} r="20" fill="#3FA34D" />
      <circle cx={cx - 9} cy={cy - 7} r="11" fill="#58CC02" />
      <circle cx={cx + 9} cy={cy - 4} r="10" fill="#89E219" />
      <circle cx={cx + 2} cy={cy + 8} r="9" fill="#58A700" />
    </g>
  );
  const books = [];
  for (let i = 0; i < 9; i++) {
    const colors = ['#FF4B4B', '#1CB0F6', '#FFC800', '#58CC02', '#CE82FF', '#FF9600'];
    books.push(<rect key={i} x={648} y={480 + i * 22} width={34} height={14} rx={3} fill={colors[i % colors.length]} />);
  }
  const lights = [];
  for (let i = 0; i < 18; i++) {
    const colors = ['#FFC800', '#FF86D0', '#89E219', '#1CB0F6'];
    lights.push(<circle key={i} className="twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} cx={46 + i * 37} cy={38 + (i % 2) * 4} r="4" fill={colors[i % 4]} />);
  }
  return (
    <svg width={WORLD_W} height={WORLD_H} viewBox={`0 0 ${WORLD_W} ${WORLD_H}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}>
      <defs>
        <pattern id="planks" width="120" height="40" patternUnits="userSpaceOnUse">
          <rect width="120" height="40" fill="#EBCB9F" />
          <rect width="120" height="20" fill="#E6C393" />
          <line x1="0" y1="20" x2="120" y2="20" stroke="#D9AE7B" strokeWidth="2" />
          <line x1="0" y1="40" x2="120" y2="40" stroke="#D9AE7B" strokeWidth="2" />
          <line x1="72" y1="0" x2="72" y2="20" stroke="#D9AE7B" strokeWidth="2" />
          <line x1="22" y1="20" x2="22" y2="40" stroke="#D9AE7B" strokeWidth="2" />
        </pattern>
        <pattern id="tiles" width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill="#F7F1E6" />
          <rect width="18" height="18" fill="#EFE5D3" />
          <rect x="18" y="18" width="18" height="18" fill="#EFE5D3" />
        </pattern>
        <radialGradient id="lampGlow">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity=".8" />
          <stop offset="1" stopColor="#FFE9A8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fireGlow">
          <stop offset="0" stopColor="#FFB547" stopOpacity=".6" />
          <stop offset="1" stopColor="#FFB547" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF8DD" stopOpacity=".65" />
          <stop offset="1" stopColor="#FFF8DD" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* floors */}
      <rect width={WORLD_W} height={WORLD_H} fill="url(#planks)" />
      <rect x="30" y="540" width="250" height="330" fill="url(#tiles)" />

      {/* window light */}
      <polygon points="80,30 200,30 250,330 40,330" fill="url(#beam)" />
      <polygon points="520,30 640,30 690,330 470,330" fill="url(#beam)" />

      {/* rugs */}
      <rect x="150" y="150" width="420" height="300" rx="34" fill="#BDEB9B" />
      <rect x="166" y="166" width="388" height="268" rx="26" fill="none" stroke="#89E219" strokeWidth="4" strokeDasharray="2 12" strokeLinecap="round" />
      <circle cx="588" cy="566" r="74" fill="#F3E5FF" />
      <circle cx="588" cy="566" r="60" fill="none" stroke="#E3C6FF" strokeWidth="4" />
      <rect x="96" y="676" width="168" height="168" rx="24" fill="#FFE1A8" opacity=".9" />
      <rect x="460" y="780" width="200" height="160" rx="28" fill="#FFD9E8" />
      <rect x="474" y="794" width="172" height="132" rx="20" fill="none" stroke="#FFB3D1" strokeWidth="4" strokeDasharray="10 8" />

      {/* glows */}
      <circle cx="106" cy="126" r="120" fill="url(#lampGlow)" />
      <circle cx="360" cy="120" r="170" fill="url(#fireGlow)" />

      {/* fireplace */}
      <rect x="290" y="30" width="140" height="56" rx="10" fill="#B5654A" />
      <rect x="290" y="30" width="140" height="56" rx="10" fill="none" stroke="#8E4A35" strokeWidth="4" />
      <rect x="318" y="38" width="84" height="40" rx="18" fill="#3A2420" />
      <g className="flicker">
        <path d="M360 76 C340 72, 342 52, 352 44 C352 56, 362 56, 360 46 C372 54, 380 70, 360 76 Z" fill="#FF9600" />
        <path d="M360 76 C350 72, 352 62, 358 56 C360 64, 366 64, 364 58 C370 64, 372 74, 360 76 Z" fill="#FFC800" />
      </g>

      {/* coffee table + mugs */}
      <rect x="300" y="248" width="120" height="56" rx="16" fill="#B07A4F" />
      <rect x="306" y="252" width="108" height="10" rx="5" fill="#C99266" />
      <circle cx="334" cy="282" r="9" fill="#FFFFFF" />
      <circle cx="334" cy="282" r="5" fill="#8A5A3A" />
      <circle cx="386" cy="278" r="9" fill="#FFFFFF" />
      <circle cx="386" cy="278" r="5" fill="#8A5A3A" />

      {/* sofa (back toward the bottom) */}
      <rect x="196" y="394" width="328" height="54" rx="20" fill="#1CB0F6" />
      <rect x="196" y="430" width="328" height="18" rx="9" fill="#1899D6" />
      <rect x="196" y="394" width="30" height="54" rx="14" fill="#1899D6" />
      <rect x="494" y="394" width="30" height="54" rx="14" fill="#1899D6" />
      <rect x="232" y="400" width="80" height="28" rx="12" fill="#84D8FF" />
      <rect x="320" y="400" width="80" height="28" rx="12" fill="#84D8FF" />
      <rect x="408" y="400" width="80" height="28" rx="12" fill="#84D8FF" />

      {/* armchairs */}
      {[98, 554].map((x) => (
        <g key={x}>
          <rect x={x} y="202" width="68" height="68" rx="20" fill="#FF9600" />
          <rect x={x + 10} y="212" width="48" height="44" rx="14" fill="#FFB547" />
        </g>
      ))}

      {/* floor lamp */}
      <circle cx="106" cy="126" r="16" fill="#FFC800" />
      <circle cx="106" cy="126" r="8" fill="#FFF3B0" />

      {/* bookshelf + beanbag */}
      <rect x="640" y="470" width="50" height="210" rx="6" fill="#8B5A3C" />
      {books}
      <ellipse cx="572" cy="586" rx="36" ry="30" fill="#CE82FF" />
      <ellipse cx="566" cy="578" rx="22" ry="17" fill="#E0B3FF" />

      {/* kitchen */}
      <rect x="30" y="560" width="50" height="300" rx="6" fill="#ECECEC" />
      <rect x="36" y="600" width="38" height="50" rx="8" fill="#BDE8FF" />
      <circle cx="55" cy="720" r="11" fill="#4B4B4B" />
      <circle cx="55" cy="752" r="11" fill="#4B4B4B" />
      {[
        [180, 690],
        [180, 830],
        [110, 760],
        [250, 760]
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 16} y={y - 16} width="32" height="32" rx="10" fill="#FFC800" />
      ))}
      <circle cx="180" cy="760" r="54" fill="#C88A5A" />
      <circle cx="180" cy="760" r="44" fill="none" stroke="#D9A274" strokeWidth="3" />
      <circle cx="166" cy="748" r="10" fill="#FFFFFF" />
      <circle cx="198" cy="772" r="13" fill="#FF4B4B" />
      <circle cx="198" cy="772" r="6" fill="#FFD1D1" />

      {/* game corner */}
      <circle cx="520" cy="860" r="18" fill="#FF86D0" />
      <circle cx="600" cy="860" r="18" fill="#1CB0F6" />
      <rect x="540" y="840" width="40" height="40" rx="8" fill="#FFFFFF" />
      <rect x="546" y="846" width="12" height="12" fill="#58CC02" />
      <rect x="562" y="862" width="12" height="12" fill="#FF4B4B" />

      {/* a sleepy cat */}
      <g transform="translate(470 182)">
        <ellipse cx="0" cy="0" rx="22" ry="15" fill="#9A9A9A" />
        <circle cx="16" cy="-8" r="10" fill="#9A9A9A" />
        <path d="M10 -16 L13 -24 L18 -16 Z M18 -16 L22 -24 L25 -14 Z" fill="#9A9A9A" />
        <path d="M-20 4 C-32 10, -30 -6, -18 -4" stroke="#9A9A9A" strokeWidth="6" fill="none" strokeLinecap="round" />
        <text x="30" y="-18" fontSize="14" fontWeight="900" fill="#777">z</text>
      </g>

      {/* plants */}
      {plant(62, 62)}
      {plant(658, 62)}
      {plant(658, 936)}

      {/* walls */}
      <rect x="0" y="0" width={WORLD_W} height="30" fill="#7A5236" />
      <rect x="0" y="0" width="30" height={WORLD_H} fill="#7A5236" />
      <rect x="690" y="0" width="30" height={WORLD_H} fill="#7A5236" />
      <rect x="0" y="970" width="330" height="30" fill="#7A5236" />
      <rect x="410" y="970" width="310" height="30" fill="#7A5236" />
      <rect x="80" y="6" width="120" height="18" rx="4" fill="#BDE8FF" stroke="#FFFFFF" strokeWidth="3" />
      <rect x="520" y="6" width="120" height="18" rx="4" fill="#BDE8FF" stroke="#FFFFFF" strokeWidth="3" />
      {lights}

      {/* door mat */}
      <rect x="334" y="930" width="72" height="34" rx="8" fill="#58CC02" />
      <text x="370" y="953" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFFFFF" fontFamily="Nunito, sans-serif">
        HOLA
      </text>
    </svg>
  );
});

const npcIds = (g) => g.members.filter((m) => m !== 'me');
const slotRadius = (n) => 28 + 8 * n;
const recomputePhase = (g, me) => {
  const n = g.members.length;
  if (g.members.includes('me')) {
    g.phase = Math.atan2(me.y - g.anchor.y, me.x - g.anchor.x) + (2 * Math.PI) / n;
  } else if (g.phase == null) {
    g.phase = -Math.PI / 2;
  }
};
const slotPos = (g, i) => {
  const n = g.members.length;
  const a = g.phase + (i * 2 * Math.PI) / n;
  const r = slotRadius(n);
  return { x: g.anchor.x + r * Math.cos(a), y: g.anchor.y + r * Math.sin(a) };
};

const initWorld = (members) => {
  const now = performance.now();
  const people = {};
  members.forEach((m, i) => {
    people[m.id] = {
      ...m,
      x: 470,
      y: 640,
      tx: null,
      ty: null,
      mode: 'wander',
      groupId: null,
      bubble: null,
      moving: false,
      nextWander: now + 1500 + Math.random() * 3000,
      voice: { pitch: 0.8 + (i % 4) * 0.14, rate: 1 }
    };
  });
  const W = { people, groups: {}, me: { x: 370, y: 900, tx: null, ty: null, groupId: null, moving: false }, gid: 0, floaters: [], tap: null, cam: { x: 186, y: 460 } };
  const n = members.length;
  const late = members[n - 1];
  const rest = members.slice(0, n - 1);
  const makeGroup = (ids, anchor) => {
    const id = `g${++W.gid}`;
    const g = { id, anchor, members: [...ids], phase: -Math.PI / 2 + Math.random(), nextTalk: now + 1200 + Math.random() * 2500, lastSpeaker: null };
    W.groups[id] = g;
    ids.forEach((pid, i) => {
      const p = people[pid];
      p.mode = 'group';
      p.groupId = id;
      const s = slotPos(g, i);
      p.x = s.x;
      p.y = s.y;
    });
    return g;
  };
  makeGroup(rest.slice(0, 3).map((m) => m.id), { x: 238, y: 332 });
  if (rest.length > 3) makeGroup(rest.slice(3, 5).map((m) => m.id), { x: 322, y: 760 });
  if (rest[5]) {
    const p = people[rest[5].id];
    p.mode = 'idle';
    p.x = 590;
    p.y = 548;
    p.idleEmoji = '📖';
  }
  rest.slice(6).forEach((m, i) => {
    const p = people[m.id];
    const starts = [
      { x: 500, y: 650 },
      { x: 430, y: 560 },
      { x: 520, y: 720 }
    ];
    Object.assign(p, starts[i % 3]);
  });
  if (late) {
    const p = people[late.id];
    p.mode = 'offstage';
    p.x = 370;
    p.y = 1030;
  }
  W.lateId = late ? late.id : null;
  W.lateAt = now + 5500;
  W.nextEvent = now + 7000;
  return W;
};

function LivingRoom({ course, avatarPreset, voiceMode, synthVoice, teaches, level, exitRef, onExit }) {
  const code = course.code;
  const lines = ROOM_LINES[code];
  // You already wear one of the portraits, so its owner sits this room out
  const members = useMemo(
    () => ROSTER.filter((p) => p.preset !== avatarPreset && (p.native === code || p.learning[code])),
    [code, avatarPreset]
  );
  const viewRef = useRef(null);
  const W = useRef(null);
  if (!W.current) W.current = initWorld(members);
  const [, setFrame] = useState(0);
  const [transcript, setTranscript] = useState([]);
  const [toast, setToastMsg] = useState(null);
  const [muted, setMuted] = useState(false);
  const [voice, setVoice] = useState(voiceMode);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(true);
  const busyRef = useRef(false);
  const keys = useRef({});
  const toastTimer = useRef(null);
  const talked = useRef(new Set());
  const startedAt = useRef(Date.now());
  const meCursor = useRef(0);
  const transcriptRef = useRef(null);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const teachRef = useRef(teaches);
  teachRef.current = teaches;

  const toastIt = (msg) => {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2300);
  };
  const floater = (x, y, text) => W.current.floaters.push({ x, y, text, born: performance.now() });

  const myGroup = () => (W.current.me.groupId ? W.current.groups[W.current.me.groupId] : null);

  const dissolveIfNeeded = (g) => {
    const W_ = W.current;
    const npcs = npcIds(g);
    const hasMe = g.members.includes('me');
    if (npcs.length === 0 || (!hasMe && npcs.length < 2)) {
      npcs.forEach((id) => {
        const p = W_.people[id];
        p.mode = 'wander';
        p.groupId = null;
        const t = randomOpenPoint();
        p.tx = t.x;
        p.ty = t.y;
      });
      if (hasMe) {
        W_.me.groupId = null;
        toastIt('Conversation ended');
        setTranscript([]);
      }
      delete W_.groups[g.id];
      return true;
    }
    recomputePhase(g, W_.me);
    return false;
  };

  const addToGroup = (g, pid) => {
    const W_ = W.current;
    if (g.members.includes(pid)) return;
    g.members.push(pid);
    if (pid === 'me') {
      W_.me.groupId = g.id;
    } else {
      const p = W_.people[pid];
      p.mode = 'group';
      p.groupId = g.id;
      p.joinGid = null;
    }
    recomputePhase(g, W_.me);
  };

  const removeFromGroup = (g, pid) => {
    const W_ = W.current;
    g.members = g.members.filter((m) => m !== pid);
    if (pid === 'me') W_.me.groupId = null;
    else {
      const p = W_.people[pid];
      p.groupId = null;
      p.mode = 'wander';
      const t = randomOpenPoint();
      p.tx = t.x;
      p.ty = t.y;
      p.nextWander = performance.now() + 4000;
    }
    dissolveIfNeeded(g);
  };

  const sayNpc = (p, text, mine, teach = false) => {
    const now = performance.now();
    p.bubble = { text, until: now + (mine ? 4200 : 3200), mine, teach };
    if (mine) {
      setTranscript((t) => [...t.slice(-12), { id: now + Math.random(), who: p.name, color: p.ring, text, teach }]);
      busyRef.current = true;
      setBusy(true);
      speakLine(text, { lang: course.speechLang, ...p.voice }).then(() => {
        busyRef.current = false;
        setBusy(false);
      });
    }
  };

  // ---- player actions -------------------------------------------------------
  const sayHi = (pid) => {
    const W_ = W.current;
    const p = W_.people[pid];
    const me = W_.me;
    playDuoSound('connect');
    const id = `g${++W_.gid}`;
    const g = { id, anchor: { x: (me.x + p.x) / 2, y: (me.y + p.y) / 2 }, members: [], phase: 0, nextTalk: performance.now() + 700, lastSpeaker: null, greet: true };
    W_.groups[id] = g;
    addToGroup(g, pid);
    addToGroup(g, 'me');
    talked.current.add(pid);
    setTranscript([]);
    floater(p.x, p.y - 40, '👋');
  };
  const joinGroup = (gid) => {
    const g = W.current.groups[gid];
    if (!g) return;
    playDuoSound('connect');
    addToGroup(g, 'me');
    npcIds(g).forEach((id) => talked.current.add(id));
    g.nextTalk = performance.now() + 700;
    g.greet = true;
    setTranscript([]);
    floater(W.current.me.x, W.current.me.y - 40, '👋');
  };
  const invite = (pid) => {
    const W_ = W.current;
    const g = myGroup();
    if (!g) return;
    const p = W_.people[pid];
    if (p.groupId) {
      const old = W_.groups[p.groupId];
      if (old) {
        old.members = old.members.filter((m) => m !== pid);
        dissolveIfNeeded(old);
      }
    }
    playDuoSound('pop');
    p.mode = 'joining';
    p.groupId = null;
    p.joinGid = g.id;
    floater(p.x, p.y - 40, '💬');
  };
  const mergeWith = (gid) => {
    const W_ = W.current;
    const mine = myGroup();
    const other = W_.groups[gid];
    if (!mine || !other) return;
    playDuoSound('match');
    mine.anchor = { x: (mine.anchor.x + other.anchor.x) / 2, y: (mine.anchor.y + other.anchor.y) / 2 };
    npcIds(other).forEach((id) => {
      addToGroup(mine, id);
      talked.current.add(id);
    });
    delete W_.groups[gid];
    recomputePhase(mine, W_.me);
    floater(mine.anchor.x, mine.anchor.y - 60, 'Groups merged!');
    toastIt('Groups merged');
    mine.nextTalk = performance.now() + 900;
    mine.greet = true;
  };
  const leave = (auto = false) => {
    const g = myGroup();
    if (!g) return;
    playDuoSound('hangup');
    floater(W.current.me.x, W.current.me.y - 40, 'Left');
    removeFromGroup(g, 'me');
    setTranscript([]);
    toastIt(auto ? 'You walked away from the conversation' : 'You left the conversation');
  };

  const userSay = async (line) => {
    const g = myGroup();
    if (!g) {
      toastIt('Walk up to someone first');
      return;
    }
    if (muted) {
      toastIt('Your mic is muted');
      return;
    }
    if (busyRef.current) return;
    playDuoSound('pop');
    busyRef.current = true;
    setBusy(true);
    const now = performance.now();
    const me = W.current.me;
    me.bubble = { text: line.say, until: now + 3800, mine: true };
    setTranscript((t) => [...t.slice(-12), { id: now, who: 'You', me: true, text: line.say, voice: voiceRef.current }]);
    if (voiceRef.current === 'synthetic') {
      await speakLine(line.say, { lang: course.speechLang, pitch: synthVoice.pitch, rate: synthVoice.rate });
    } else {
      await sleep(1100);
    }
    busyRef.current = false;
    setBusy(false);
    const g2 = myGroup();
    if (g2) {
      g2.nextTalk = performance.now() + 500;
      g2.lastSpeaker = 'me';
    }
  };
  const speakNext = () => {
    const line = lines.me[meCursor.current % lines.me.length];
    meCursor.current += 1;
    userSay(line);
  };

  // ---- simulation loop ----------------------------------------------------------
  useEffect(() => {
    let raf;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const W_ = W.current;
      const me = W_.me;

      // player movement (keys or tap target)
      const k = keys.current;
      let kx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      let ky = (k.down ? 1 : 0) - (k.up ? 1 : 0);
      me.moving = false;
      if (kx || ky) {
        const l = Math.hypot(kx, ky);
        me.path = null;
        me.moving = tryMove(me, (kx / l) * PLAYER_SPEED * dt, (ky / l) * PLAYER_SPEED * dt);
      } else if (me.path && me.path.length) {
        const wp = me.path[0];
        const dx = wp.x - me.x;
        const dy = wp.y - me.y;
        const d = Math.hypot(dx, dy);
        if (d < 4) me.path.shift();
        else {
          const s = Math.min(d, PLAYER_SPEED * dt);
          me.moving = tryMove(me, (dx / d) * s, (dy / d) * s);
          if (!me.moving) me.path = null;
        }
      }

      // late arrival walks in through the door
      if (W_.lateId && now > W_.lateAt) {
        const p = W_.people[W_.lateId];
        p.mode = 'enter';
        p.tx = 370;
        p.ty = 880;
        W_.lateId = null;
        floater(370, 900, `${p.name} arrived`);
      }

      // NPC movement
      Object.values(W_.people).forEach((p) => {
        let target = null;
        let speed = NPC_SPEED;
        let free = false;
        if (p.mode === 'group') {
          const g = W_.groups[p.groupId];
          if (!g) {
            p.mode = 'wander';
            p.groupId = null;
          } else {
            const idx = npcIds(g).indexOf(p.id);
            target = slotPos(g, idx);
            free = true;
          }
        } else if (p.mode === 'joining') {
          const g = W_.groups[p.joinGid];
          if (!g) {
            p.mode = 'wander';
            p.joinGid = null;
          } else {
            target = g.anchor;
            speed = 95;
            free = true;
            if (dist(p, g.anchor) < slotRadius(g.members.length + 1) + 10) {
              addToGroup(g, p.id);
              floater(p.x, p.y - 40, 'Joined');
              if (g.members.includes('me')) {
                playDuoSound('pop');
                toastIt(`${p.name} joined your conversation`);
                talked.current.add(p.id);
                g.nextTalk = now + 600;
                g.greetBy = p.id;
              }
            }
          }
        } else if (p.mode === 'wander' || p.mode === 'enter') {
          if (p.tx == null || now > p.nextWander + 12000) {
            const t = randomOpenPoint();
            p.tx = t.x;
            p.ty = t.y;
            p.nextWander = now + 3000 + Math.random() * 4000;
          }
          target = { x: p.tx, y: p.ty };
          if (p.mode === 'enter') free = true;
        }
        p.moving = false;
        if (target) {
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d > 2) {
            const s = Math.min(d, speed * dt);
            if (free) {
              p.x += (dx / d) * s;
              p.y += (dy / d) * s;
              p.moving = s > 0.3;
            } else {
              p.moving = tryMove(p, (dx / d) * s, (dy / d) * s);
              if (!p.moving) p.tx = null;
            }
          } else if (p.mode === 'enter') {
            p.mode = 'wander';
            p.tx = null;
          } else if (p.mode === 'wander' && now > p.nextWander) {
            p.tx = null;
          }
        }
        if (p.bubble && now > p.bubble.until) p.bubble = null;
      });
      if (me.bubble && now > me.bubble.until) me.bubble = null;

      // conversations
      Object.values(W_.groups).forEach((g) => {
        const mine = g.members.includes('me');
        if (now < g.nextTalk) return;
        if (mine && busyRef.current) {
          g.nextTalk = now + 500;
          return;
        }
        const npcs = npcIds(g);
        if (!npcs.length) return;
        let speakerId = g.greetBy && npcs.includes(g.greetBy) ? g.greetBy : pick(npcs.filter((id) => id !== g.lastSpeaker).length ? npcs.filter((id) => id !== g.lastSpeaker) : npcs);
        const p = W_.people[speakerId];
        let text;
        let teach = false;
        if (mine && (g.greet || g.greetBy)) text = pick(lines.greet);
        else if (mine && p.learning.EN && teachRef.current.includes('EN') && Math.random() < 0.35) {
          text = pick(lines.teach);
          teach = true;
        } else text = pick(lines.chat);
        g.greet = false;
        g.greetBy = null;
        g.lastSpeaker = speakerId;
        sayNpc(p, text, mine, teach);
        g.nextTalk = now + (mine ? 5200 + Math.random() * 2500 : 3000 + Math.random() * 3500);
      });

      // walking out of range = leaving
      const g = myGroup();
      if (g && dist(me, g.anchor) > LEAVE_R) leave(true);

      // ambient events: people join, merge and drift apart
      if (now > W_.nextEvent) {
        W_.nextEvent = now + 6500 + Math.random() * 5000;
        const freeNpcs = Object.values(W_.people).filter((p) => p.mode === 'wander' || p.mode === 'idle');
        const npcGroups = Object.values(W_.groups).filter((x) => !x.members.includes('me'));
        const mg = myGroup();
        const r = Math.random();
        if (mg && mg.members.length < 5 && freeNpcs.length && r < 0.55) {
          const p = pick(freeNpcs);
          p.mode = 'joining';
          p.joinGid = mg.id;
        } else if (freeNpcs.length && npcGroups.length && r < 0.8) {
          const p = pick(freeNpcs);
          p.mode = 'joining';
          p.joinGid = pick(npcGroups).id;
        } else {
          const big = npcGroups.filter((x) => x.members.length >= 3);
          if (big.length) {
            const gg = pick(big);
            const id = pick(npcIds(gg));
            const p = W_.people[id];
            floater(p.x, p.y - 40, '👋 Bye!');
            removeFromGroup(gg, id);
          }
        }
      }

      W_.floaters = W_.floaters.filter((f) => now - f.born < 1800);

      // camera follows the player
      const panelH = myGroup() ? 318 : 200;
      const midY = (112 + (VIEW_H - panelH)) / 2;
      const cx = Math.max(-20, Math.min(WORLD_W - VIEW_W + 20, me.x - VIEW_W / 2));
      const cy = Math.max(-110, Math.min(WORLD_H - VIEW_H + panelH + 10, me.y - midY));
      W_.cam.x += (cx - W_.cam.x) * 0.12;
      W_.cam.y += (cy - W_.cam.y) * 0.12;

      setFrame((f) => (f + 1) % 1000000);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // keyboard movement (arrow keys / WASD) + space to act
  const actionRef = useRef(null);
  useEffect(() => {
    const map = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
    const down = (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      const k = map[e.key.toLowerCase()];
      if (k) {
        keys.current[k] = true;
        setHint(false);
        e.preventDefault();
      } else if (e.key === ' ' && actionRef.current) {
        e.preventDefault();
        actionRef.current();
      }
    };
    const up = (e) => {
      if (e.key === ' ' && e.target && e.target.tagName === 'BUTTON') e.preventDefault();
      const k = map[e.key.toLowerCase()];
      if (k) keys.current[k] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  useEffect(() => {
    if (transcriptRef.current) transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
  }, [transcript]);

  const exit = () => {
    stopSpeech();
    playDuoSound('hangup');
    onExit({ people: talked.current.size, seconds: Math.round((Date.now() - startedAt.current) / 1000) });
  };
  exitRef.current = exit;

  const onTap = (e) => {
    const el = viewRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = rect.width / VIEW_W;
    const W_ = W.current;
    const x = (e.clientX - rect.left) / ratio + W_.cam.x;
    const y = (e.clientY - rect.top) / ratio + W_.cam.y;
    W_.me.path = findPath(W_.me, { x: Math.max(20, Math.min(WORLD_W - 20, x)), y: Math.max(20, Math.min(WORLD_H - 20, y)) });
    W_.tap = { x, y, born: performance.now() };
    setHint(false);
  };
  const walkTo = (p) => {
    const W_ = W.current;
    // stand just outside the person (or their group circle), on a walkable spot
    const g = p.groupId && W_.groups[p.groupId];
    const c = g ? g.anchor : p;
    const rr = g ? slotRadius(g.members.length) + 34 : 50;
    let spot = null;
    const base = Math.atan2(W_.me.y - c.y, W_.me.x - c.x);
    for (let k = 0; k < 16 && !spot; k++) {
      const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8);
      const q = { x: c.x + Math.cos(a) * rr, y: c.y + Math.sin(a) * rr };
      if (!blocked(q.x, q.y, 18)) spot = q;
    }
    W_.me.path = findPath(W_.me, spot || { x: c.x, y: c.y + rr });
    setHint(false);
    playDuoSound('pop');
  };

  // ---- derived state for rendering ---------------------------------------------
  const W_ = W.current;
  const me = W_.me;
  const now = performance.now();
  const mg = myGroup();
  const people = Object.values(W_.people).filter((p) => p.mode !== 'offstage');
  let nearest = null;
  people.forEach((p) => {
    if (p.mode === 'enter') return;
    if (mg && (mg.members.includes(p.id) || p.joinGid === mg.id)) return;
    const d = dist(me, p);
    if (d < NEAR_R && (!nearest || d < nearest.d)) nearest = { p, d };
  });
  let nearby = null;
  if (nearest) {
    const p = nearest.p;
    const g = p.groupId && W_.groups[p.groupId] && !W_.groups[p.groupId].members.includes('me') ? W_.groups[p.groupId] : null;
    nearby = g ? { type: 'group', g, people: npcIds(g).map((id) => W_.people[id]) } : { type: 'person', p, people: [p] };
  }
  let primary = null;
  if (nearby) {
    if (!mg && nearby.type === 'person') primary = { label: 'Say hi', run: () => sayHi(nearby.p.id) };
    else if (!mg) primary = { label: 'Join in', run: () => joinGroup(nearby.g.id) };
    else if (nearby.type === 'person') primary = { label: `Invite ${nearby.p.name}`, run: () => invite(nearby.p.id) };
    else primary = { label: 'Merge groups', run: () => mergeWith(nearby.g.id) };
  }
  actionRef.current = primary ? primary.run : null;

  const roleOf = (p) =>
    p.native === code
      ? { label: 'Native', color: '#B38600', bg: '#FFF4CC' }
      : (() => {
          const lv = LEVELS.find((l) => l.id === p.learning[code]);
          return { label: lv.label, color: lv.color, bg: '#F7F7F7' };
        })();
  const canHelp = (p) => Object.keys(p.learning).filter((l) => teaches.includes(l));
  const goodMatch = (p) => p.native === code && canHelp(p).length > 0;

  const sorted = [...people].sort((a, b) => goodMatch(b) - goodMatch(a));

  const token = (p, isMe = false) => {
    const speaking = !!(p.bubble && now < p.bubble.until);
    const inMine = mg && (isMe || mg.members.includes(p.id));
    const ring = isMe ? C.macaw : p.ring;
    const bob = p.moving ? Math.abs(Math.sin(now / 90)) * -3 : 0;
    return (
      <div key={isMe ? 'me' : p.id} style={{ position: 'absolute', left: p.x - 23, top: p.y - 23 + bob, width: 46, height: 46, zIndex: Math.round(p.y) + 10 }}>
        <div style={{ position: 'absolute', left: 5, top: 38, width: 36, height: 12, borderRadius: '50%', background: 'rgba(60,35,20,.22)' }} />
        {speaking && <div className="speak-ring" style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: `3px solid ${inMine ? C.feather : 'rgba(255,255,255,.8)'}` }} />}
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', overflow: 'hidden', border: `3px solid ${ring}`, background: '#fff', boxShadow: '0 3px 0 rgba(0,0,0,.15)' }}>
          {isMe ? <PeerAvatar preset={avatarPreset} isSpeaking={speaking} crop /> : <PeerAvatar preset={p.preset} isSpeaking={speaking} crop />}
        </div>
        {!isMe && goodMatch(p) && (
          <div style={{ position: 'absolute', right: -6, top: -6, width: 20, height: 20, borderRadius: 10, background: C.bee, border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Star className="w-3 h-3" fill="#fff" color="#fff" />
          </div>
        )}
        {p.idleEmoji && p.mode === 'idle' && <div style={{ position: 'absolute', left: -12, top: -8, fontSize: 16 }}>{p.idleEmoji}</div>}
        <div
          style={{
            position: 'absolute',
            top: 50,
            left: '50%',
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            fontSize: 11,
            fontWeight: 900,
            padding: '1px 7px',
            borderRadius: 8,
            background: isMe ? C.macaw : 'rgba(255,255,255,.95)',
            color: isMe ? '#fff' : C.eel,
            boxShadow: '0 2px 0 rgba(0,0,0,.1)'
          }}
        >
          {isMe ? 'You' : p.name}
          {!isMe && p.native === code && <CourseFlag code={code} width={14} style={{ marginLeft: 4, marginTop: -2 }} />}
        </div>
      </div>
    );
  };

  const bubble = (p, isMe = false) => {
    if (!p.bubble || now > p.bubble.until) return null;
    const { main } = splitSub(p.bubble.text);
    const mine = p.bubble.mine;
    return (
      <div key={`b-${isMe ? 'me' : p.id}`} style={{ position: 'absolute', left: p.x, top: p.y - 34, transform: 'translate(-50%, -100%)', zIndex: 5000 }}>
      <div
        className="pop-in"
        style={{
          maxWidth: 170,
          width: 'max-content',
          padding: '6px 9px',
          borderRadius: 14,
          background: '#fff',
          border: `2px solid ${p.bubble.teach ? C.bee : mine ? C.blueJay : C.swan}`,
          fontSize: 12,
          fontWeight: 800,
          lineHeight: 1.25,
          color: C.eel,
          opacity: mine ? 1 : 0.6,
          boxShadow: '0 3px 0 rgba(0,0,0,.08)'
        }}
      >
        <div style={{ display: '-webkit-box', WebkitLineClamp: mine ? 3 : 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{main}</div>
      </div>
      </div>
    );
  };

  const groupCircle = (g) => {
    const mine = g.members.includes('me');
    const r = slotRadius(g.members.length) + 30;
    return (
      <div
        key={`gc-${g.id}`}
        style={{
          position: 'absolute',
          left: g.anchor.x - r,
          top: g.anchor.y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: '50%',
          background: mine ? 'rgba(88,204,2,.16)' : 'rgba(255,255,255,.22)',
          border: `3px dashed ${mine ? 'rgba(88,167,0,.6)' : 'rgba(255,255,255,.75)'}`,
          transition: 'all .4s ease',
          zIndex: 2
        }}
      />
    );
  };

  const capsule = (text, color, bg) => (
    <span style={{ fontSize: 11, fontWeight: 900, color, background: bg, padding: '2px 7px', borderRadius: 8, whiteSpace: 'nowrap' }}>{text}</span>
  );

  const personCard = (p) => {
    const role = roleOf(p);
    const helps = canHelp(p);
    return (
      <div key={p.id} className="flex items-center gap-2.5">
        <div style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', border: `3px solid ${p.ring}`, flexShrink: 0 }}>
          <PeerAvatar preset={p.preset} crop />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className="flex items-center gap-1.5">
            <span style={{ fontSize: 16, fontWeight: 900, color: C.eel }}>{p.name}</span>
            {capsule(p.native === code ? 'Native' : role.label, role.color, role.bg)}
          </div>
          <div style={{ fontSize: 12, fontWeight: 800, color: C.wolf, marginTop: 1 }}>
            {helps.length ? (
              <span style={{ color: '#B38600' }}>Learning {helps.map((l) => LANGS[l].name).join(' and ')}, which you can help with</span>
            ) : (
              `Speaks ${LANGS[p.native].name}`
            )}
          </div>
        </div>
      </div>
    );
  };

  // ---- render --------------------------------------------------------------------
  const tapAge = W_.tap ? now - W_.tap.born : 9999;
  const myNpcs = mg ? npcIds(mg).map((id) => W_.people[id]) : [];
  const joiningMine = mg ? people.filter((p) => p.mode === 'joining' && p.joinGid === mg.id) : [];

  return (
    <div className="absolute inset-0 fade-in" style={{ zIndex: 30, background: '#2E2018' }}>
      <div ref={viewRef} onPointerDown={onTap} style={{ position: 'absolute', inset: 0, overflow: 'hidden', cursor: 'pointer', touchAction: 'none' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width: WORLD_W, height: WORLD_H, transform: `translate(${-W_.cam.x}px, ${-W_.cam.y}px)` }}>
          <RoomArt />
          {Object.values(W_.groups).map(groupCircle)}
          <div
            style={{
              position: 'absolute',
              left: me.x - NEAR_R,
              top: me.y - NEAR_R,
              width: NEAR_R * 2,
              height: NEAR_R * 2,
              borderRadius: '50%',
              border: `2px dashed ${nearby ? 'rgba(28,176,246,.8)' : 'rgba(28,176,246,.35)'}`,
              background: nearby ? 'rgba(28,176,246,.08)' : 'transparent',
              zIndex: 3,
              pointerEvents: 'none'
            }}
          />
          {tapAge < 600 && (
            <div
              style={{
                position: 'absolute',
                left: W_.tap.x - 14,
                top: W_.tap.y - 8,
                width: 28,
                height: 16,
                borderRadius: '50%',
                border: `3px solid ${C.macaw}`,
                opacity: 1 - tapAge / 600,
                transform: `scale(${1 + tapAge / 600})`,
                zIndex: 4
              }}
            />
          )}
          {people.map((p) => token(p))}
          {token(me, true)}
          {people.map((p) => bubble(p))}
          {bubble(me, true)}
          {W_.floaters.map((f, i) => {
            const age = (now - f.born) / 1800;
            return (
              <div
                key={`f-${i}-${f.born}`}
                style={{
                  position: 'absolute',
                  left: f.x,
                  top: f.y - age * 40,
                  transform: 'translateX(-50%)',
                  opacity: 1 - age,
                  zIndex: 6000,
                  fontSize: 13,
                  fontWeight: 900,
                  color: '#fff',
                  textShadow: '0 2px 0 rgba(0,0,0,.35)',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none'
                }}
              >
                {f.text}
              </div>
            );
          })}
        </div>
      </div>

      <div className="absolute inset-x-0 top-0 pointer-events-none" style={{ height: 120, zIndex: 35, background: 'linear-gradient(rgba(46,32,24,.9), rgba(46,32,24,.55) 45%, rgba(46,32,24,0))' }} />

      {/* Top HUD */}
      <div className="absolute inset-x-0 flex items-start justify-between gap-2" style={{ top: 56, padding: '0 14px', zIndex: 40, pointerEvents: 'none' }}>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={exit}
          aria-label="Leave room"
          className="duo-btn duo-white flex items-center justify-center"
          style={{ width: 44, height: 44, color: C.wolf, pointerEvents: 'auto', borderRadius: 14 }}
        >
          <X className="w-5 h-5" strokeWidth={3} />
        </button>
        <div className="flex-1 bg-white rounded-2xl px-3 py-1.5" style={{ border: `2px solid ${C.swan}`, boxShadow: `0 3px 0 ${C.swan}`, pointerEvents: 'auto' }} onPointerDown={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1.5" style={{ fontSize: 14, fontWeight: 900, color: C.eel }}>
            Cozy Living Room
            <span className="super-chip">SUPER</span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 800, color: C.wolf }}>
            <CourseFlag code={code} width={16} className="mr-1 -mt-0.5" />{people.length} people here
          </div>
        </div>
      </div>

      {hint && (
        <div className="absolute rise-in" style={{ top: 116, left: 14, right: 14, zIndex: 40, pointerEvents: 'none' }}>
          <div className="mx-auto rounded-2xl px-3 py-2 text-white text-center" style={{ background: 'rgba(19,31,36,.85)', fontSize: 13, fontWeight: 800 }}>
            Tap the floor to walk. Get close to someone to start talking.
          </div>
        </div>
      )}

      {toast && (
        <div className="absolute inset-x-0 flex justify-center pointer-events-none" style={{ bottom: mg ? 336 : 216, zIndex: 60 }}>
          <div className="pop-in whitespace-nowrap text-white" style={{ background: C.eel, padding: '7px 14px', borderRadius: 999, fontSize: 13, fontWeight: 900 }}>
            {toast}
          </div>
        </div>
      )}

      {/* Bottom panel */}
      <div
        className="absolute inset-x-0 bottom-0 bg-white"
        onPointerDown={(e) => e.stopPropagation()}
        style={{ zIndex: 50, borderRadius: '28px 28px 0 0', padding: '14px 16px 30px', boxShadow: '0 -6px 24px rgba(0,0,0,.18)' }}
      >
        {!mg && !nearby && (
          <div>
            <div className="flex items-center justify-between">
              <span style={{ fontSize: 15, fontWeight: 900, color: C.eel }}>Who’s here</span>
              <span className="flex items-center gap-1" style={{ fontSize: 13, fontWeight: 800, color: '#B38600' }}>
                <Star className="w-3.5 h-3.5" fill={C.bee} color={C.bee} /> Good match
              </span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar mt-2 -mx-4 px-4 pb-1">
              {sorted.map((p) => (
                <button
                  key={p.id}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    walkTo(p);
                  }}
                  className="shrink-0 flex flex-col items-center gap-1"
                  style={{ width: 58 }}
                >
                  <div style={{ position: 'relative', width: 50, height: 50 }}>
                    <div style={{ width: 50, height: 50, borderRadius: 25, overflow: 'hidden', border: `3px solid ${p.ring}` }}>
                      <PeerAvatar preset={p.preset} crop />
                    </div>
                    {goodMatch(p) && (
                      <span style={{ position: 'absolute', right: -3, top: -3, width: 18, height: 18, borderRadius: 9, background: C.bee, border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Star className="w-2.5 h-2.5" fill="#fff" color="#fff" />
                      </span>
                    )}
                    {p.groupId && (
                      <span
                        aria-label="In a conversation"
                        style={{ position: 'absolute', left: -3, bottom: -3, width: 18, height: 18, borderRadius: 9, background: C.macaw, border: '2px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <MessageCircle className="w-2.5 h-2.5" color="#fff" strokeWidth={3.5} />
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 900, color: C.eel }}>{p.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {!mg && nearby && (
          <div className="rise-in" key={nearby.type === 'group' ? nearby.g.id : nearby.p.id}>
            <div style={{ fontSize: 15, fontWeight: 900, color: C.eel }}>
              {nearby.type === 'group' ? `${nearby.people.length} people talking` : 'Nearby'}
            </div>
            <div className="mt-2 space-y-2">{nearby.people.slice(0, 2).map(personCard)}</div>
            {nearby.people.length > 2 && <div style={{ fontSize: 12, fontWeight: 800, color: C.wolf, marginTop: 4 }}>+{nearby.people.length - 2} more</div>}
            <button className="duo-btn duo-green w-full mt-3 flex items-center justify-center gap-2" style={{ height: 50, fontSize: 15 }} onClick={primary.run}>
              <MessageCircle className="w-5 h-5" strokeWidth={3} /> {primary.label}
            </button>
          </div>
        )}

        {mg && (
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                {myNpcs.map((p, i) => {
                  const speaking = !!(p.bubble && now < p.bubble.until);
                  return (
                    <div
                      key={p.id}
                      title={p.name}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        overflow: 'hidden',
                        border: `3px solid ${speaking ? C.feather : '#fff'}`,
                        marginLeft: i ? -8 : 0,
                        boxShadow: `0 0 0 2px ${speaking ? C.seaSponge : C.swan}`,
                        background: '#fff',
                        zIndex: 10 - i
                      }}
                    >
                      <PeerAvatar preset={p.preset} crop />
                    </div>
                  );
                })}
                <span style={{ fontSize: 14, fontWeight: 900, color: C.eel, marginLeft: 10 }}>
                  {myNpcs.length === 1 ? `You & ${myNpcs[0].name}` : `You + ${myNpcs.length} people`}
                </span>
              </div>
              <span className="flex items-center gap-1" style={{ fontSize: 11, fontWeight: 900, color: C.featherDark }}>
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: C.feather }} /> LIVE
              </span>
            </div>
            {joiningMine.length > 0 && (
              <div style={{ fontSize: 12, fontWeight: 800, color: C.macaw, marginTop: 4 }}>{joiningMine.map((p) => p.name).join(', ')} is walking over…</div>
            )}

            <div ref={transcriptRef} className="no-scrollbar space-y-1.5" style={{ height: 96, overflowY: 'auto', marginTop: 8 }}>
              {transcript.length === 0 && <div style={{ fontSize: 13, fontWeight: 700, color: C.hare, paddingTop: 30, textAlign: 'center' }}>Say hello!</div>}
              {transcript.map((l) => {
                const { main, sub } = splitSub(l.text);
                return (
                  <div key={l.id} className="rise-in" style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3, color: C.eel }}>
                    <span style={{ fontWeight: 900, color: l.me ? C.macaw : l.color }}>{l.who}: </span>
                    {main}
                    {sub && <span style={{ color: C.hare }}> — {sub}</span>}
                    {l.teach && <span style={{ marginLeft: 6 }}>{capsule('You can help', '#B38600', '#FFF4CC')}</span>}
                  </div>
                );
              })}
            </div>

            {nearby && primary && (
              <div className="flex items-center gap-2 mt-2 p-2 rounded-xl" style={{ background: C.iguana, border: `2px solid ${C.blueJay}` }}>
                <span style={{ flex: 1, fontSize: 12, fontWeight: 800, color: C.humpback }}>
                  {nearby.type === 'group' ? `${nearby.people.map((p) => p.name).join(', ')} are nearby` : `${nearby.p.name} is nearby`}
                </span>
                <button className="duo-btn duo-blue px-3" style={{ height: 34, fontSize: 12, borderRadius: 12 }} onClick={primary.run}>
                  {primary.label}
                </button>
              </div>
            )}

            <div className="flex gap-2 overflow-x-auto no-scrollbar mt-2 -mx-4 px-4 pb-1">
              {lines.me.map((l) => (
                <button
                  key={l.label}
                  disabled={busy}
                  onClick={() => userSay(l)}
                  className="duo-chip shrink-0 rounded-xl border-2"
                  style={{ padding: '7px 11px', fontSize: 13, fontWeight: 800, borderColor: C.swan, boxShadow: `0 3px 0 ${C.swan}`, color: busy ? C.hare : C.eel, background: '#fff' }}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 mt-3">
              <button
                className={`duo-btn flex items-center justify-center ${muted ? 'duo-red' : 'duo-white'}`}
                style={{ width: 48, height: 48, color: muted ? '#fff' : C.eel }}
                onClick={() => {
                  playDuoSound('pop');
                  setMuted((m) => !m);
                }}
                aria-label={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <MicOff className="w-5 h-5" strokeWidth={2.5} /> : <Mic className="w-5 h-5" strokeWidth={2.5} />}
              </button>
              <button
                className="duo-btn duo-white flex items-center justify-center"
                style={{
                  width: 48,
                  height: 48,
                  color: voice === 'synthetic' ? C.macaw : C.eel,
                  background: voice === 'synthetic' ? C.iguana : '#fff',
                  borderColor: voice === 'synthetic' ? C.blueJay : C.swan,
                  boxShadow: `0 4px 0 ${voice === 'synthetic' ? C.blueJay : C.swan}`
                }}
                onClick={() => {
                  const next = voice === 'synthetic' ? 'real' : 'synthetic';
                  setVoice(next);
                  playDuoSound('pop');
                  toastIt(next === 'real' ? 'Real voice on' : `Synthetic voice on (${synthVoice.label})`);
                }}
                aria-label="Switch voice"
              >
                <AudioLines className="w-5 h-5" strokeWidth={2.5} />
              </button>
              <button className={`duo-btn flex-1 flex items-center justify-center gap-2 ${busy ? 'duo-disabled' : 'duo-green'}`} style={{ height: 48, fontSize: 14 }} disabled={busy} onClick={speakNext}>
                <Mic className="w-5 h-5" strokeWidth={3} /> Speak
              </button>
              <button className="duo-btn duo-red flex items-center justify-center gap-1.5 px-3" style={{ height: 48, fontSize: 13 }} onClick={() => leave(false)}>
                <PhoneOff className="w-5 h-5" strokeWidth={2.5} /> Leave
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==========================================================================
   APP
   ========================================================================== */
export default function App() {
  const [liveChat, setLiveChat] = useState(false);
  const liveFrame = useRef(null);
  const liveButton = useRef(null);

  useEffect(() => {
    const returnToConnect = (event) => {
      if (event.origin !== window.location.origin || event.source !== liveFrame.current?.contentWindow) return;
      // Duos' "Edit" on the avatar card opens the same call identity sheet as the Connect tab
      if (event.data === 'character-chat:edit-identity') {
        playDuoSound('pop');
        setSheet('edit');
        return;
      }
      if (event.data !== 'character-chat:back') return;
      setLiveChat(false);
      requestAnimationFrame(() => liveButton.current?.focus());
    };
    window.addEventListener('message', returnToConnect);
    return () => window.removeEventListener('message', returnToConnect);
  }, []);
  // Navigation
  // Duos (the live call) is Mandarin, so the demo starts on the Chinese course to match.
  const [courseIdx, setCourseIdx] = useState(2);
  const [tab, setTab] = useState('connect'); // learn | connect | safety | profile
  const [panelOpen, setPanelOpen] = useState(true);
  // Demo mode: the learner call (Duos) plays a scripted partner, so it can be tested on one device.
  // Shared with the Duos frame through localStorage; D toggles it from either side.
  const [duosDemo, setDuosDemo] = useState(() => {
    try { return localStorage.getItem('duos-demo') === 'on'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('duos-demo', duosDemo ? 'on' : 'off'); } catch {}
  }, [duosDemo]);
  useEffect(() => {
    const onStorage = (e) => { if (e.key === 'duos-demo') setDuosDemo(e.newValue === 'on'); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const [scale, setScale] = useState(1);

  // Call identity (the privacy defaults)
  const [avatarPreset, setAvatarPreset] = useState(2);
  const [voiceMode, setVoiceMode] = useState('synthetic'); // 'synthetic' | 'real'
  const [synthVoiceId, setSynthVoiceId] = useState('warm');
  const [sheet, setSheet] = useState(null); // null | 'edit'

  // Call flow
  // Lily is scripted here; calls with real learners happen in Duos (the iframe below).
  const [phase, setPhase] = useState('idle'); // idle | ringing | call | recap
  const [mode, setMode] = useState(null); // 'lily'
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState([]);
  const [partnerSpeaking, setPartnerSpeaking] = useState(false);
  const [meSpeaking, setMeSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [input, setInput] = useState('');
  const [stats, setStats] = useState({ turns: 0, phrases: 0 });
  // Where the Lily conversation is: the node whose replies are on offer, or null once she's said bye
  const [nodeId, setNodeId] = useState(null);
  const [learned, setLearned] = useState([]); // tips Lily gave, for the recap
  const [showTranslation, setShowTranslation] = useState(true);
  // Duo Talk eases people in: the learner call unlocks after a call with Lily, like a
  // locked node on the Learn path. Saved per browser; presenter controls skip the lock.
  const LILY_DONE_KEY = 'duo-talk-lily-done';
  const [warmedUp, setWarmedUp] = useState(() => {
    try {
      return localStorage.getItem(LILY_DONE_KEY) === '1';
    } catch (e) {
      return false;
    }
  });
  const unlockLearners = (on) => {
    setWarmedUp(on);
    try {
      if (on) localStorage.setItem(LILY_DONE_KEY, '1');
      else localStorage.removeItem(LILY_DONE_KEY);
    } catch (e) {}
  };
  const [toast, setToast] = useState(null);

  // Connect Rooms (Super)
  const [subscribed, setSubscribed] = useState(false);
  const [roomStep, setRoomStep] = useState(null); // null | 'paywall' | 'setup'
  const [inRoom, setInRoom] = useState(false);
  const [roomLevel, setRoomLevel] = useState('intermediate');
  const [roomTeaches, setRoomTeaches] = useState(['EN', 'KO']);
  const roomExitRef = useRef(null);

  const course = COURSES[courseIdx];
  const synthVoice = SYNTH_VOICES.find((v) => v.id === synthVoiceId);
  const duosVoice = voiceMode === 'real' ? 'real' : synthVoiceId;

  // Duos reads the call identity from its URL once, then follows edits by message,
  // so changing your avatar while Duos is open never reloads it.
  const liveSrc = useMemo(
    () => `/character-chat?connect&avatar=${avatarPreset}&voice=${duosVoice}`,
    [liveChat]
  );
  useEffect(() => {
    if (!liveChat) return;
    liveFrame.current?.contentWindow?.postMessage(
      { type: 'character-chat:identity', avatar: avatarPreset, voice: duosVoice },
      window.location.origin
    );
  }, [liveChat, avatarPreset, duosVoice]);
  const inCallFlow = ['ringing', 'call', 'recap'].includes(phase);

  const callToken = useRef(0);
  const lastLilyLine = useRef(null); // what "say that again" repeats
  const timers = useRef([]);
  const toastTimer = useRef(null);
  const transcriptRef = useRef(null);

  // ---- helpers -------------------------------------------------------------
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  };
  const pushLine = (line) => setTranscript((t) => [...t, { id: Date.now() + Math.random(), ...line }]);
  const script = course.lily;
  const node = nodeId ? script.nodes[nodeId] : null;

  // ---- responsive phone scaling -------------------------------------------
  useEffect(() => {
    const fit = () => {
      const byH = (window.innerHeight - 40) / PHONE_H;
      const byW = (window.innerWidth - 24) / PHONE_W;
      setScale(Math.min(1, byH, byW));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // Load TTS voices early (Chrome populates asynchronously)
  useEffect(() => {
    try {
      window.speechSynthesis && window.speechSynthesis.getVoices();
    } catch (e) {}
  }, []);

  // ---- call timer ------------------------------------------------------------
  useEffect(() => {
    if (phase !== 'call') return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // keep transcript scrolled to newest line
  useEffect(() => {
    if (transcriptRef.current) transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
  }, [transcript, listening]);

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  // ---- partner line -----------------------------------------------------------
  const partnerSays = async (text, tip, token, { slow = false } = {}) => {
    pushLine({ who: 'them', text, tip, slow });
    if (tip) {
      setStats((s) => ({ ...s, phrases: s.phrases + 1 }));
      setLearned((l) => [...l, tip]);
    }
    setPartnerSpeaking(true);
    await speakLine(text, { lang: course.speechLang, ...LILY_VOICE, ...(slow && { rate: LILY_SLOW_RATE }) });
    if (callToken.current === token) setPartnerSpeaking(false);
  };

  // Lily asks the question at a node, then hands the turn back.
  const lilyAsks = async (id, token) => {
    const next = script.nodes[id];
    setNodeId(id);
    lastLilyLine.current = next.line;
    await partnerSays(next.line, null, token);
  };

  // ---- start flows -------------------------------------------------------------
  const resetCall = () => {
    clearTimers();
    stopSpeech();
    setTranscript([]);
    setSeconds(0);
    setStats({ turns: 0, phrases: 0 });
    setPartnerSpeaking(false);
    setMeSpeaking(false);
    setListening(false);
    setBusy(false);
    setKeyboardOpen(false);
    setNodeId(null);
    setLearned([]);
    lastLilyLine.current = null;
  };

  const startLily = () => {
    resetCall();
    const token = ++callToken.current;
    setSheet(null);
    setMode('lily');
    setPhase('ringing');
    // Fetch Lily's lines while the phone rings, so she answers without a pause.
    // Her opener goes first, then each question, then her reactions.
    const nodes = Object.values(script.nodes);
    [script.nodes[script.start].line, ...nodes.map((n) => n.line), ...nodes.flatMap((n) => n.options.map((o) => o.reply))].forEach((line) =>
      prefetchSpeech(spokenText(line), { lang: course.speechLang, ...LILY_VOICE })
    );
    playDuoSound('ring');
    later(() => playDuoSound('ring'), 1100);
    later(() => {
      if (callToken.current !== token) return;
      playDuoSound('connect');
      setPhase('call');
      setBusy(true);
      later(async () => {
        await lilyAsks(script.start, token);
        if (callToken.current === token) setBusy(false);
      }, 450);
    }, 2000);
  };

  const hangUp = () => {
    if (!inCallFlow || phase === 'recap') return;
    playDuoSound('hangup');
    setToast(null);
    callToken.current += 1;
    clearTimers();
    stopSpeech();
    setPartnerSpeaking(false);
    setMeSpeaking(false);
    setListening(false);
    setBusy(false);
    if (phase === 'call' && stats.turns > 0) {
      setPhase('recap');
      unlockLearners(true);
    }
    else {
      setPhase('idle');
      setMode(null);
    }
  };

  const closeRecap = () => {
    playDuoSound('pop');
    setPhase('idle');
    setMode(null);
  };

  // ---- the user speaks -----------------------------------------------------------
  // `option` is the scripted reply this turn counts as; `text` is what they actually
  // said or typed (shown in the transcript), which may differ from option.say.
  const userSays = async (text, option) => {
    if (phase !== 'call' || busy || !option) return;
    const token = callToken.current;
    playDuoSound('pop');
    setBusy(true);
    pushLine({ who: 'me', text });
    setStats((s) => ({ ...s, turns: s.turns + 1 }));
    setMeSpeaking(true);
    await sleep(900);
    if (callToken.current !== token) return;
    setMeSpeaking(false);
    await sleep(350);
    if (callToken.current !== token) return;
    lastLilyLine.current = option.reply;
    await partnerSays(option.reply, option.tip, token);
    if (callToken.current !== token) return;
    if (option.next) {
      await sleep(450);
      if (callToken.current !== token) return;
      await lilyAsks(option.next, token);
      if (callToken.current === token) setBusy(false);
    } else {
      // She said bye: the call wraps up on its own.
      setNodeId(null);
      later(() => {
        if (callToken.current !== token) return;
        callToken.current += 1;
        playDuoSound('hangup');
        setBusy(false);
        setPhase('recap');
        unlockLearners(true);
      }, 1100);
    }
  };

  // "Can you say that again, slower?": Lily repeats her last line at a slower pace.
  const askRepeat = async () => {
    if (phase !== 'call' || busy || !lastLilyLine.current) return;
    const token = callToken.current;
    const line = lastLilyLine.current;
    playDuoSound('pop');
    setBusy(true);
    pushLine({ who: 'me', text: script.repeat.say });
    setMeSpeaking(true);
    await sleep(800);
    if (callToken.current !== token) return;
    setMeSpeaking(false);
    await sleep(300);
    if (callToken.current !== token) return;
    // "Okay. Slower." + her last line, with both translations joined
    const ack = splitSub(script.repeat.reply);
    const last = splitSub(line);
    const a = subParts(ack.sub, false);
    const b = subParts(last.sub, false);
    const sub = joinSub({ roman: a.roman && b.roman && `${a.roman} ${b.roman}`, english: a.english && b.english && `${a.english} ${b.english}` });
    const text = `${ack.main} ${last.main}${sub ? ` (${sub})` : ''}`;
    await partnerSays(text, null, token, { slow: true });
    if (callToken.current === token) setBusy(false);
  };

  const onSpeakPress = () => {
    if (phase !== 'call' || busy || listening || !node) return;
    playDuoSound('pop');
    const options = node.options;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const finishWith = (heard) => {
      setListening(false);
      // Nothing heard (no mic, or silence): speak the first suggestion for them.
      userSays(heard || options[0].say, heard ? closestOption(heard, options) : options[0]);
    };
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = course.speechLang;
        rec.interimResults = false;
        let handled = false;
        const done = (heard) => {
          if (handled) return;
          handled = true;
          finishWith(heard);
        };
        rec.onresult = (e) => done(e.results[0][0].transcript);
        rec.onerror = () => done(null);
        rec.onend = () => done(null);
        setListening(true);
        rec.start();
        later(() => {
          try {
            rec.stop();
          } catch (e) {}
        }, 4500);
        return;
      } catch (e) {
        // fall through to simulated capture
      }
    }
    setListening(true);
    later(() => finishWith(null), 1100);
  };

  const onTypedSubmit = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !node || busy) return;
    setInput('');
    userSays(text, closestOption(text, node.options));
  };

  const previewVoice = (v) => {
    playDuoSound('pop');
    speakLine(course.voicePreview, { lang: course.speechLang, pitch: v.pitch, rate: v.rate });
  };

  const switchCourse = (idx) => {
    if (inCallFlow || inRoom) return;
    playDuoSound('pop');
    setCourseIdx(idx);
  };

  // ---- presenter keyboard shortcuts ---------------------------------------------
  const keyRef = useRef({});
  // ---- Connect Rooms flow ----------------------------------------------------------
  const openRooms = () => {
    if (phase !== 'idle' || inRoom) return;
    playDuoSound('pop');
    setTab('connect');
    setSheet(null);
    setRoomStep(subscribed ? 'setup' : 'paywall');
  };
  const startTrial = () => {
    playDuoSound('match');
    setSubscribed(true);
    setRoomStep('setup');
    showToast('Super is on');
  };
  const enterRoom = () => {
    playDuoSound('connect');
    setRoomStep(null);
    setInRoom(true);
  };
  const exitRoom = ({ people, seconds }) => {
    setInRoom(false);
    roomExitRef.current = null;
    showToast(people ? `You talked with ${people} ${people === 1 ? 'person' : 'people'}` : 'You left the room');
  };

  const openLiveChat = () => {
    playDuoSound('pop');
    setTab('connect');
    setLiveChat(true);
  };
  // What learners tap: respects the Lily-first lock.
  const tryLiveChat = () => {
    if (!warmedUp) {
      playDuoSound('pop');
      showToast('Finish a call with Lily first');
      return;
    }
    openLiveChat();
  };
  const resetLocks = () => {
    setSubscribed(false);
    unlockLearners(false);
    showToast('Locks reset');
  };

  // ---- design tool: jump to any screen (dev only; stripped from builds) ----------
  if (import.meta.env.DEV) {
    const sampleCall = () => {
      const first = script.nodes[script.start];
      const pick = first.options[0];
      const lines = [
        { who: 'them', text: first.line },
        { who: 'me', text: pick.say },
        { who: 'them', text: pick.reply, tip: pick.tip },
        { who: 'them', text: script.nodes[pick.next].line },
      ];
      setTranscript(lines.map((l, i) => ({ id: i, ...l })));
      setNodeId(pick.next);
      setLearned([pick.tip]);
      setSeconds(94);
      setStats({ turns: 1, phrases: 1 });
    };
    const flow = (m, p, extra) => () => { setMode(m); setPhase(p); extra?.(); };
    const screens = {
      'Home tabs': {
        'Connect': () => setTab('connect'),
        'Connect (unlocked)': () => setWarmedUp(true),
        'Learn': () => setTab('learn'),
        'Safety': () => setTab('safety'),
        'Profile': () => setTab('profile'),
        'Call identity (sheet)': () => setSheet('edit'),
      },
      'Call Lily': {
        'Ringing': flow('lily', 'ringing'),
        'In call': flow('lily', 'call', sampleCall),
        'Recap': flow('lily', 'recap', sampleCall),
      },
      'Connect Rooms': {
        'Paywall': () => setRoomStep('paywall'),
        'Room setup': () => { setSubscribed(true); setRoomStep('setup'); },
        'In a room': () => { setSubscribed(true); setInRoom(true); },
      },
      'Duos': { 'Duos': () => setLiveChat(true) },
    };
    window.__designScreens = {
      groups: Object.fromEntries(Object.entries(screens).map(([g, s]) => [g, Object.keys(s)])),
      go: (group, name) => {
        callToken.current += 1;
        resetCall();
        clearTimeout(toastTimer.current);
        setToast(null);
        setSheet(null);
        setRoomStep(null);
        setInRoom(false);
        setLiveChat(false);
        setPhase('idle');
        setMode(null);
        setTab('connect');
        setWarmedUp(false);
        screens[group][name]();
      },
    };
  }

  keyRef.current = { phase, sheet, startLily, hangUp, switchCourse, closeRecap, inRoom, roomStep, openRooms, liveChat, openLiveChat, resetLocks };
  useEffect(() => {
    const onKey = (e) => {
      const k = keyRef.current;
      const key = e.key.toLowerCase();
      const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      if (key === 'd' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {
        setDuosDemo((on) => !on);
        return;
      }
      if (k.liveChat) return;
      if (typing && key !== 'escape') return;
      if (k.inRoom) {
        if (key === 'escape' && roomExitRef.current) roomExitRef.current();
        else if (key === 'h') setPanelOpen((o) => !o);
        return;
      }
      if (key === 'escape') {
        if (k.roomStep) setRoomStep(null);
        else if (k.sheet) setSheet(null);
        else if (k.phase === 'recap') k.closeRecap();
        else k.hangUp();
      } else if (key === 'l' && k.phase === 'idle' && !k.roomStep) k.startLily();
      else if (key === 'p' && k.phase === 'idle' && !k.roomStep && !k.sheet) k.openLiveChat();
      else if (key === 'r' && k.phase === 'idle') k.openRooms();
      else if (key === 'u') k.resetLocks();
      else if (key === 'h') setPanelOpen((o) => !o);
      else if (['1', '2', '3'].includes(key) && k.phase === 'idle') k.switchCourse(Number(key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const goTab = (t) => {
    playDuoSound('pop');
    setTab(t);
  };

  /* ========================================================================
     RENDER: SCREENS
     ======================================================================== */
  const darkStatus = phase === 'ringing' || inRoom;

  const StatusBar = () => (
    <div
      className="absolute top-0 inset-x-0 h-[50px] z-[60] flex items-center justify-between px-8 pointer-events-none"
      style={{ color: darkStatus ? '#fff' : '#000' }}
    >
      <span className="text-[15px] font-extrabold tracking-tight">9:41</span>
      <div className="absolute left-1/2 -translate-x-1/2 top-[11px] w-[120px] h-[34px] rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <Signal className="w-4 h-4" strokeWidth={2.75} />
        <Wifi className="w-4 h-4" strokeWidth={2.75} />
        <BatteryFull className="w-6 h-6" strokeWidth={2} />
      </span>
    </div>
  );

  const StatIcon = {
    streak: (
      <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true">
        <path d="M11 1.5c.6 3.2 2.6 4.9 4.6 7 1.9 2 3.4 4.2 3.4 7.3 0 4.5-3.6 7.7-8 7.7s-8-3.2-8-7.7c0-2.6 1.1-4.6 2.6-6.2.4 1.6 1.2 2.7 2.4 3.2-.5-4.6 1.4-8.6 3-11.3z" fill={C.fox} />
        <path d="M11 12.2c1.6 1.6 3.4 3 3.4 5.3A3.4 3.4 0 0111 21a3.4 3.4 0 01-3.4-3.5c0-2.3 1.8-3.7 3.4-5.3z" fill={C.bee} />
      </svg>
    ),
    gem: (
      <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true">
        <path d="M11 1l9.5 5.5v11L11 23 1.5 17.5v-11z" fill={C.macaw} />
        <path d="M11 1l9.5 5.5L11 12 1.5 6.5z" fill="#4FC8FF" />
        <path d="M11 12l9.5-5.5v11L11 23z" fill={C.macawDark} />
        <path d="M5 7.4l3.4-2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
      </svg>
    ),
    energy: (
      <svg width="26" height="20" viewBox="0 0 26 20" aria-hidden="true">
        <rect x="1" y="2" width="21" height="16" rx="4.5" fill="#FF86D0" />
        <rect x="22.5" y="7" width="2.5" height="6" rx="1.2" fill="#FF86D0" />
        <path d="M12.8 4.5L7.6 11h3.6l-1.4 4.5L15.4 9h-3.7z" fill="#fff" />
      </svg>
    )
  };

  const TopStats = () => (
    <header className="pt-[54px] px-5 pb-2 flex items-center justify-between bg-white shrink-0">
      <button
        onClick={() => switchCourse((courseIdx + 1) % COURSES.length)}
        className="flex items-center rounded-lg transition-opacity duration-200 hover:opacity-80"
        title="Switch course"
      >
        <CourseFlag code={course.code} width={32} />
        <span className="ml-2 font-extrabold text-[16px]" style={{ color: C.wolf }}>35</span>
      </button>
      <span className="flex items-center gap-1.5 font-extrabold text-[16px]" style={{ color: C.fox }}>
        {StatIcon.streak} 365
      </span>
      <span className="flex items-center gap-1.5 font-extrabold text-[16px]" style={{ color: C.macaw }}>
        {StatIcon.gem} 1,420
      </span>
      <span className="flex items-center gap-1.5 font-extrabold text-[16px]" style={{ color: '#FF86D0' }}>
        {StatIcon.energy} 25
      </span>
    </header>
  );

  const NavIcon = {
    learn: (
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M6 14.5h20V27a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" fill={C.bee} />
        <path d="M6 14.5h20v3H6z" fill={C.beeDark} />
        <rect x="12.5" y="18.5" width="7" height="10.5" rx="1.5" fill="#B66E28" />
        <path d="M14.2 3.6a2.6 2.6 0 0 1 3.6 0l11 10.2c1 .9.3 2.6-1 2.6H4.2c-1.3 0-2-1.7-1-2.6z" fill={C.cardinal} />
        <path d="M3.4 15.3c.2.7.8 1.1 1.5 1.1h22.2c.7 0 1.3-.4 1.5-1.1z" fill={C.cardinalDark} />
        <circle cx="16" cy="10.4" r="2.1" fill="#fff" />
      </svg>
    ),
    connect: (
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M12 6h14a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-1v4.2c0 .8-.9 1.2-1.5.7L18.6 21H12a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z" fill={C.macaw} />
        <path d="M6 11h11a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-5.4l-4.3 3.7c-.6.5-1.5.1-1.5-.7V25H6a4 4 0 0 1-4-4v-6a4 4 0 0 1 4-4z" fill={C.feather} stroke="#fff" strokeWidth="1.6" />
        <circle cx="7.4" cy="18" r="1.6" fill="#fff" />
        <circle cx="11.5" cy="18" r="1.6" fill="#fff" />
        <circle cx="15.6" cy="18" r="1.6" fill="#fff" />
      </svg>
    ),
    profile: (
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M4.5 29c0-6.4 5.1-10.5 11.5-10.5S27.5 22.6 27.5 29z" fill={C.beetle} />
        <path d="M4.5 29c.2-1.3.6-2.5 1.2-3.6h20.6c.6 1.1 1 2.3 1.2 3.6z" fill={C.beetleDark} />
        <circle cx="16" cy="11" r="7.5" fill="#FFD4A8" />
        <path d="M8.5 10.4C8.7 6.2 12 3.5 16 3.5s7.3 2.7 7.5 6.9c-2.6.3-5.6-.8-7.5-2.9-1.9 2.1-4.9 3.2-7.5 2.9z" fill="#6B3E1F" />
        <circle cx="13.3" cy="12.2" r="1.1" fill={C.eel} />
        <circle cx="18.7" cy="12.2" r="1.1" fill={C.eel} />
      </svg>
    )
  };

  const NavBar = () => {
    const items = [
      { id: 'learn', label: 'Learn' },
      { id: 'connect', label: 'Duo Talk', dot: true },
      { id: 'profile', label: 'Profile' }
    ];
    return (
      <nav className="px-4 pt-2.5 pb-7 border-t-2 bg-white flex items-center justify-around shrink-0" style={{ borderColor: C.swan }}>
        {items.map(({ id, label, dot }) => {
          const active = tab === id || (id === 'connect' && tab === 'safety');
          return (
            <button
              key={id}
              onClick={() => goTab(id)}
              aria-label={label}
              aria-current={active ? 'page' : undefined}
              className="relative w-[52px] h-[48px] rounded-xl flex items-center justify-center border-2 transition-colors duration-200"
              style={{
                background: active ? C.iguana : 'transparent',
                borderColor: active ? C.blueJay : 'transparent'
              }}
            >
              {NavIcon[id]}
              {dot && !active && <span className="absolute top-1 right-1.5 w-3 h-3 rounded-full border-2 border-white" style={{ background: C.cardinal }} />}
            </button>
          );
        })}
      </nav>
    );
  };

  const IdentitySummary = () => (
    <div className="duo-card p-3 flex items-center gap-3">
      <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0" style={{ background: AVATAR_BG[avatarPreset] }}>
        <PeerAvatar preset={avatarPreset} />
      </div>
      <div className="flex-1 min-w-0 text-[15px] font-black" style={{ color: C.eel }}>
        You
        <span className="font-bold" style={{ color: C.wolf }}>
          {' · '}
          {voiceMode === 'synthetic' ? `${synthVoice.label} voice` : 'Real voice'}
        </span>
      </div>
      <button
        onClick={() => {
          playDuoSound('pop');
          setSheet('edit');
        }}
        aria-label="Edit how you appear"
        className="text-[13px] font-black uppercase tracking-wide px-2 min-h-[44px]"
        style={{ color: C.macaw }}
      >
        Edit
      </button>
    </div>
  );

  const ConnectTab = () => (
    <div className="px-4 pt-3 pb-6 space-y-4">
      <h1 className="text-[26px] font-black leading-tight" style={{ color: C.eel }}>
        Duo Talk
      </h1>

      {/* Lily first: an AI warm-up with no one else listening. Until that's done, a
          "Start here" bubble (like the one on the Learn path) points at this card. */}
      <div className="duo-card duo-card-press p-4 relative" onClick={startLily}>
        {!warmedUp && (
          <div className="absolute -top-4 right-4 pointer-events-none">
            {/* <div
              className="floaty duo-tooltip whitespace-nowrap bg-white border-2 rounded-xl px-2.5 py-1 text-[13px] font-black uppercase tracking-wide"
              style={{ borderColor: C.swan, color: C.beetle }}
            >
              Start here
            </div> */}
          </div>
        )}
        <div className="flex items-center gap-3.5">
          <div className="w-[64px] h-[64px] rounded-2xl overflow-hidden shrink-0 border-2" style={{ borderColor: '#E6DEFF' }}>
            <LilyAvatarSVG isCardIcon />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-[19px] font-black leading-tight flex items-center gap-2" style={{ color: C.eel }}>
              Practice with Lily
              <span aria-hidden="true" className="text-[11px] font-black uppercase px-1.5 py-0.5 rounded-md text-white" style={{ background: C.beetle }}>
                AI
              </span>
            </h2>
            <p className="text-[14px] font-bold mt-0.5" style={{ color: C.wolf }}>
              No one else is listening
            </p>
          </div>
        </div>
        <button
          className={`duo-btn ${warmedUp ? 'duo-white' : 'duo-purple'} w-full mt-4 py-3 text-[14px]`}
          onClick={(e) => {
            e.stopPropagation();
            startLily();
          }}
        >
          Call Lily
        </button>
      </div>

      {/* A 3-minute call with another learner (Duos), unlocked by a Lily call */}
      <div className="duo-card duo-card-press p-4" onClick={tryLiveChat}>
        <div className="flex items-center gap-3.5">
          <div className="relative w-[70px] h-[64px] shrink-0">
            <div className="absolute left-0 top-0 w-[46px] h-[46px] rounded-xl overflow-hidden border-2 border-white" style={{ background: AVATAR_BG[0] }}>
              <PeerAvatar preset={0} />
            </div>
            <div className="absolute right-0 bottom-0 w-[46px] h-[46px] rounded-xl overflow-hidden border-2 border-white" style={{ background: AVATAR_BG[1] }}>
              <PeerAvatar preset={1} />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-[19px] font-black leading-tight" style={{ color: C.eel }}>
              Talk with a learner
            </h2>
            <p className="text-[14px] font-bold mt-0.5" style={{ color: C.wolf }}>
              3-min voice call · Mandarin
            </p>
          </div>
        </div>
        {warmedUp ? (
          <button
            ref={liveButton}
            className="duo-btn duo-green w-full mt-4 py-3 text-[14px]"
            onClick={(e) => {
              e.stopPropagation();
              openLiveChat();
            }}
          >
            Start
          </button>
        ) : (
          // Says why it's locked and how to unlock it, instead of a grey button that looks broken.
          <button
            ref={liveButton}
            aria-disabled="true"
            className="w-full mt-4 px-3 py-3 rounded-2xl border-2 border-dashed flex items-center justify-center gap-2 text-[15px] font-extrabold"
            style={{ borderColor: C.swan, background: C.polar, color: C.wolf }}
            onClick={(e) => {
              e.stopPropagation();
              tryLiveChat();
            }}
          >
            <Lock className="w-4 h-4 shrink-0" strokeWidth={3} aria-hidden="true" />
            Unlocks after a call with Lily
          </button>
        )}
      </div>

      {/* Open group rooms (Super) */}
      <div className="duo-card duo-card-press p-4" onClick={openRooms}>
        <div className="relative rounded-xl overflow-hidden" style={{ height: 112, background: '#EBCB9F' }}>
          <svg width="100%" height="100%" viewBox="0 0 300 112" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0 }} aria-hidden="true">
            <rect width="300" height="112" fill="#EBCB9F" />
            {[0, 1, 2, 3, 4].map((i) => (
              <line key={i} x1="0" y1={i * 24 + 12} x2="300" y2={i * 24 + 12} stroke="#D9AE7B" strokeWidth="2" />
            ))}
            <rect x="40" y="14" width="190" height="84" rx="18" fill="#BDEB9B" />
            <rect x="70" y="80" width="130" height="26" rx="10" fill="#1CB0F6" />
            <rect x="70" y="96" width="130" height="10" rx="5" fill="#1899D6" />
            <rect x="112" y="34" width="50" height="22" rx="8" fill="#B07A4F" />
            <circle cx="262" cy="30" r="16" fill="#58CC02" />
            <circle cx="262" cy="34" r="12" fill="#C46A3A" />
            <circle cx="250" cy="90" r="40" fill="#FFE9A8" opacity=".5" />
            <circle cx="104" cy="48" r="44" fill="none" stroke="rgba(88,167,0,.55)" strokeWidth="3" strokeDasharray="6 6" />
          </svg>
          {[
            { p: ROSTER[0], x: 70, y: 18 },
            { p: ROSTER[3], x: 108, y: 44 },
            { p: ROSTER[5], x: 56, y: 56 },
            { p: ROSTER[6], x: 214, y: 50 }
          ].map(({ p, x, y }) => (
            <div key={p.id} style={{ position: 'absolute', left: x, top: y, width: 34, height: 34, borderRadius: 17, overflow: 'hidden', border: `3px solid ${p.ring}`, background: '#fff' }}>
              <PeerAvatar preset={p.preset} crop />
            </div>
          ))}
          <div aria-hidden="true" style={{ position: 'absolute', left: 230, top: 18, background: '#fff', borderRadius: 10, padding: '2px 7px', fontSize: 11, fontWeight: 900, color: C.eel, border: `2px solid ${C.swan}` }}>¡Hola!</div>
          <span className="super-chip" style={{ position: 'absolute', left: 8, top: 8 }}>
            SUPER
          </span>
        </div>
        <h2 className="text-[19px] font-black leading-tight mt-3" style={{ color: C.eel }}>
          Rooms
        </h2>
        <button
          className="duo-btn duo-super w-full mt-4 py-3 text-[14px] flex items-center justify-center gap-2"
          onClick={(e) => {
            e.stopPropagation();
            openRooms();
          }}
        >
          {!subscribed && <Lock className="w-4 h-4" strokeWidth={3} />} {subscribed ? 'Enter a room' : 'Unlock with Super'}
        </button>
      </div>

      {IdentitySummary()}

      <button
        onClick={() => goTab('safety')}
        className="flex items-center gap-2 px-1 min-h-[44px] text-[15px] font-extrabold"
        style={{ color: C.macawDark }}
      >
        <ShieldCheck className="w-5 h-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
        Safety
      </button>
    </div>
  );

  const LearnTab = () => {
    const nodes = [
      { x: 0, kind: 'done', icon: Check },
      { x: -56, kind: 'done', icon: Star },
      { x: -24, kind: 'connect', icon: Mic },
      { x: 40, kind: 'locked', icon: Lock },
      { x: 10, kind: 'locked', icon: BookOpen }
    ];
    return (
      <div className="pb-6">
        <div className="sticky top-0 z-10 bg-white px-4 pt-2 pb-1">
          <div className="rounded-2xl text-white flex items-stretch overflow-hidden" style={{ background: C.feather, boxShadow: `0 4px 0 ${C.featherDark}` }}>
            <div className="flex-1 px-4 py-3">
              <div className="text-[13px] font-extrabold uppercase tracking-wide" style={{ color: 'rgba(255,255,255,.7)' }}>Section 2, Unit 4</div>
              <div className="text-[18px] font-extrabold leading-tight">Order at a café</div>
            </div>
            <button
              onClick={() => showToast('Guidebook coming soon')}
              className="w-[56px] flex items-center justify-center border-l-2 transition-colors duration-200 hover:bg-black/5"
              style={{ borderColor: C.featherDark }}
              title="Guidebook"
            >
              <BookOpen className="w-6 h-6" strokeWidth={2.75} />
            </button>
          </div>
        </div>
        <div className="flex flex-col items-center gap-5 pt-10">
          {nodes.map((n, i) => {
            const Icon = n.icon;
            const colors =
              n.kind === 'done'
                ? { bg: C.feather, sh: C.featherDark, fg: '#fff' }
                : n.kind === 'connect'
                  ? { bg: C.beetle, sh: C.beetleDark, fg: '#fff' }
                  : { bg: C.swan, sh: '#CECECE', fg: C.hare };
            return (
              <div key={i} className="relative" style={{ transform: `translateX(${n.x}px)`, marginTop: n.kind === 'connect' ? 36 : 0 }}>
                {n.kind === 'connect' && (
                  <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                    <div
                      className="floaty duo-tooltip whitespace-nowrap bg-white border-2 rounded-xl px-3 py-1.5 text-[15px] font-black uppercase tracking-wide"
                      style={{ borderColor: C.swan, color: C.beetle }}
                    >
                      Start
                    </div>
                  </div>
                )}
                <button
                  onClick={() => {
                    if (n.kind === 'connect') tryLiveChat();
                    else if (n.kind === 'done') showToast('Lesson complete');
                    else showToast('Finish the lessons above to unlock');
                  }}
                  className="duo-btn rounded-full flex items-center justify-center"
                  style={{
                    width: 70,
                    height: 64,
                    borderRadius: '50%',
                    background: colors.bg,
                    boxShadow: `0 7px 0 ${colors.sh}`,
                    color: colors.fg
                  }}
                >
                  <Icon className="w-7 h-7" strokeWidth={3} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const SafetyTab = () => {
    const items = [
      { icon: Users, bg: C.seaSponge, fg: C.featherDark, title: 'Age-verified matching', body: 'Adults, teens and kids are matched separately. Minors are never matched with adults.' },
      { icon: EyeOff, bg: '#F3E5FF', fg: C.beetleDark, title: 'Avatars only', body: 'Your avatar talks for you. Duo Talk never uses your camera.' },
      { icon: AudioLines, bg: C.iguana, fg: C.macawDark, title: 'Change your voice', body: 'Use your real voice or a changed one. Pick before each call.' },
      { icon: ShieldAlert, bg: '#FFE5E5', fg: C.cardinalDark, title: 'Personal info filter', body: 'Phone numbers, addresses and social handles are muted in real time before your partner hears them.' },
      { icon: Flag, bg: '#FFF4CC', fg: '#B38600', title: 'One-tap report & block', body: 'End the call and report in one step. Our safety team reviews every report.' }
    ];
    return (
      <div className="px-4 pt-4 pb-6 space-y-3">
        <button
          onClick={() => goTab('connect')}
          className="flex items-center gap-1 text-[15px] font-black uppercase tracking-wide"
          style={{ color: C.hare }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={3} /> Back
        </button>
        <div className="rounded-2xl p-4 text-white" style={{ background: C.macaw, boxShadow: `0 4px 0 ${C.macawDark}` }}>
          <h2 className="text-[22px] font-black leading-tight">Safety</h2>
        </div>
        {items.map(({ icon, bg, fg, title, body }) => (
          <div key={title} className="duo-card p-3.5 flex items-start gap-3">
            <IconTile icon={icon} bg={bg} fg={fg} />
            <div>
              <h3 className="text-[15px] font-black" style={{ color: C.eel }}>
                {title}
              </h3>
              <p className="text-[13px] font-bold leading-snug mt-0.5" style={{ color: C.wolf }}>
                {body}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const ProfileTab = () => (
    <div className="px-4 pt-4 pb-6 space-y-4">
      <div className="flex items-center gap-4">
        <div className="w-24 h-24 rounded-3xl overflow-hidden border-2" style={{ borderColor: C.swan, background: AVATAR_BG[avatarPreset] }}>
          <PeerAvatar preset={avatarPreset} />
        </div>
        <div>
          <div className="text-[22px] font-black" style={{ color: C.eel }}>
            Sarah
          </div>
          <div className="text-[14px] font-bold" style={{ color: C.wolf }}>
            Joined March 2024
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Flame, color: C.fox, value: '365', label: 'Day streak' },
          { icon: Users, color: C.feather, value: '28', label: 'Live calls' },
          { icon: Sparkles, color: C.beetle, value: '42', label: 'Phrases learned' },
          { icon: Clock, color: C.macaw, value: '3h 12m', label: 'Time speaking' }
        ].map(({ icon: Icon, color, value, label }) => (
          <div key={label} className="duo-card p-3 flex items-center gap-2.5">
            <Icon className="w-6 h-6" style={{ color }} strokeWidth={2.75} />
            <div>
              <div className="text-[17px] font-black leading-none" style={{ color: C.eel }}>
                {value}
              </div>
              <div className="text-[12px] font-bold mt-0.5" style={{ color: C.hare }}>
                {label}
              </div>
            </div>
          </div>
        ))}
      </div>
      {IdentitySummary()}
    </div>
  );

  /* ---- Call identity sheet ---------------------------------------------------- */
  const IdentitySheet = () => (
    <div className="absolute inset-0 z-40 flex flex-col justify-end fade-in" style={{ background: 'rgba(0,0,0,.45)' }} onClick={() => setSheet(null)}>
      <div className="slide-up bg-white rounded-t-[28px] px-5 pt-3 pb-8" onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1.5 rounded-full mx-auto mb-3" style={{ background: C.swan }} />
        <div className="flex items-start justify-between">
          <h2 className="text-[22px] font-black leading-tight" style={{ color: C.eel }}>
            How you appear
          </h2>
          <button onClick={() => setSheet(null)} aria-label="Close" className="p-1 -mr-1">
            <X className="w-6 h-6" style={{ color: C.hare }} strokeWidth={3} />
          </button>
        </div>

        {/* Avatar picker */}
        <div className="flex items-center gap-4 mt-4">
          <div className="w-[88px] h-[88px] rounded-2xl overflow-hidden border-2 shrink-0" style={{ borderColor: C.swan, background: AVATAR_BG[avatarPreset] }}>
            <PeerAvatar preset={avatarPreset} />
          </div>
          <div className="flex-1">
            <div className="text-[15px] font-black" style={{ color: C.eel }}>
              Avatar
            </div>
            <div className="grid grid-cols-5 gap-1.5 mt-1.5">
              {AVATAR_SRC.map((_, p) => (
                <button
                  key={p}
                  onClick={() => {
                    playDuoSound('pop');
                    setAvatarPreset(p);
                  }}
                  className="avatar-choice aspect-square rounded-xl overflow-hidden border-2"
                  style={{
                    borderColor: avatarPreset === p ? C.macaw : C.swan,
                    boxShadow: avatarPreset === p ? `0 0 0 2px ${C.iguana}` : 'none',
                    background: AVATAR_BG[p]
                  }}
                  aria-label={`Avatar ${p + 1}`}
                >
                  <PeerAvatar preset={p} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Voice choice */}
        <div className="mt-4">
          <div className="text-[15px] font-black" style={{ color: C.eel }}>
            Voice
          </div>
          <div className="grid grid-cols-2 gap-2 mt-1.5">
            {[
              { id: 'synthetic', label: 'Changed voice' },
              { id: 'real', label: 'Real voice' }
            ].map((o) => {
              const active = voiceMode === o.id;
              return (
                <button
                  key={o.id}
                  onClick={() => {
                    playDuoSound('pop');
                    setVoiceMode(o.id);
                  }}
                  className="duo-chip text-left p-3 rounded-2xl border-2"
                  style={{
                    borderColor: active ? C.blueJay : C.swan,
                    background: active ? C.iguana : '#fff',
                    boxShadow: `0 4px 0 ${active ? C.blueJay : C.swan}`
                  }}
                >
                  <div className="text-[15px] font-black" style={{ color: active ? C.macawDark : C.eel }}>
                    {o.label}
                  </div>
                </button>
              );
            })}
          </div>
          {voiceMode === 'synthetic' && (
            <div className="flex gap-2 mt-3 rise-in">
              {SYNTH_VOICES.map((v) => {
                const active = synthVoiceId === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => {
                      setSynthVoiceId(v.id);
                      previewVoice(v);
                    }}
                    className="duo-chip flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border-2 text-[14px] font-black"
                    style={{
                      borderColor: active ? C.blueJay : C.swan,
                      color: active ? C.macaw : C.wolf,
                      background: active ? C.iguana : '#fff',
                      boxShadow: `0 3px 0 ${active ? C.blueJay : C.swan}`
                    }}
                  >
                    <Play className="w-3.5 h-3.5" fill="currentColor" /> {v.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          className="duo-btn duo-green w-full mt-5 py-3.5 text-[15px]"
          onClick={() => {
            playDuoSound('pop');
            setSheet(null);
          }}
        >
          Save
        </button>
      </div>
    </div>
  );

  /* ---- Rooms: paywall --------------------------------------------------------- */
  const PaywallSheet = () => (
    <div className="absolute inset-0 z-40 flex flex-col justify-end fade-in" style={{ background: 'rgba(0,0,0,.5)' }} onClick={() => setRoomStep(null)}>
      <div className="slide-up rounded-t-[28px] px-5 pt-3 pb-8 text-white relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #0C1F3F 0%, #1B1446 100%)' }} onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1.5 rounded-full mx-auto mb-4 bg-white/25" />
        <button onClick={() => setRoomStep(null)} aria-label="Close" className="absolute top-4 right-4 p-1">
          <X className="w-6 h-6 text-white/60" strokeWidth={3} />
        </button>
        <div className="text-[13px] font-black tracking-[0.2em] super-text">SUPER DUOLINGO</div>
        <h2 className="text-[26px] font-black leading-tight mt-1">Practice in live rooms</h2>
        <p className="text-[15px] font-bold mt-1.5 leading-snug" style={{ color: '#B9C7E6' }}>
          Walk up to someone in a shared room and start talking.
        </p>
        <div className="mt-5 space-y-3">
          {[
            'Unlimited rooms',
            'Matched to your level',
            'Same avatar and voice settings'
          ].map((t) => (
            <div key={t} className="flex items-start gap-3">
              <span className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 super-grad">
                <Check className="w-4 h-4 text-white" strokeWidth={4} />
              </span>
              <div className="text-[15px] font-black leading-7">{t}</div>
            </div>
          ))}
        </div>
        <button className="duo-btn w-full mt-6 py-3.5 text-[15px]" style={{ background: '#fff', color: '#1B1446', boxShadow: '0 4px 0 #9AA8D6' }} onClick={startTrial}>
          Try 1 week for free
        </button>
        <button className="w-full mt-3 text-[13px] font-black uppercase tracking-wide" style={{ color: '#8FA3C8' }} onClick={() => setRoomStep(null)}>
          No thanks
        </button>
      </div>
    </div>
  );

  /* ---- Rooms: setup ----------------------------------------------------------- */
  const RoomSetupSheet = () => {
    const teachOptions = ['EN', 'KO', 'ES', 'JA', 'ZH', 'FR'].filter((l) => l !== course.code);
    return (
      <div className="absolute inset-0 z-40 flex flex-col justify-end fade-in" style={{ background: 'rgba(0,0,0,.45)' }} onClick={() => setRoomStep(null)}>
        <div className="slide-up bg-white rounded-t-[28px] px-5 pt-3 pb-8" onClick={(e) => e.stopPropagation()}>
          <div className="w-10 h-1.5 rounded-full mx-auto mb-3" style={{ background: C.swan }} />
          <div className="flex items-start justify-between">
            <div>
              <span className="super-chip">SUPER</span>
              <h2 className="text-[22px] font-black leading-tight mt-1.5" style={{ color: C.eel }}>
                Room settings
              </h2>
            </div>
            <button onClick={() => setRoomStep(null)} aria-label="Close" className="p-1 -mr-1">
              <X className="w-6 h-6" style={{ color: C.hare }} strokeWidth={3} />
            </button>
          </div>

          <div className="mt-4 text-[15px] font-black" style={{ color: C.eel }}>
            Language
          </div>
          <div className="grid grid-cols-3 gap-2 mt-1.5">
            {COURSES.map((c, i) => {
              const active = courseIdx === i;
              return (
                <button
                  key={c.code}
                  onClick={() => switchCourse(i)}
                  className="py-2 rounded-xl border-2 flex flex-col items-center"
                  style={{ borderColor: active ? C.blueJay : C.swan, background: active ? C.iguana : '#fff', boxShadow: `0 3px 0 ${active ? C.blueJay : C.swan}` }}
                >
                  <CourseFlag code={c.code} width={34} />
                  <span className="text-[13px] font-black mt-1" style={{ color: active ? C.macawDark : C.eel }}>
                    {c.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 text-[15px] font-black" style={{ color: C.eel }}>
            Your level
          </div>
          <div className="space-y-2 mt-1.5">
            {LEVELS.map((lv) => {
              const active = roomLevel === lv.id;
              return (
                <button
                  key={lv.id}
                  onClick={() => {
                    playDuoSound('pop');
                    setRoomLevel(lv.id);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl border-2 text-left"
                  style={{ borderColor: active ? C.blueJay : C.swan, background: active ? C.iguana : '#fff', boxShadow: `0 3px 0 ${active ? C.blueJay : C.swan}` }}
                >
                  <span className="flex items-end gap-[3px]" style={{ height: 18 }}>
                    {[1, 2, 3].map((b) => (
                      <span key={b} style={{ width: 5, height: 6 + b * 4, borderRadius: 3, background: b <= lv.bars ? lv.color : C.swan }} />
                    ))}
                  </span>
                  <span className="flex-1">
                    <span className="block text-[15px] font-black" style={{ color: active ? C.macawDark : C.eel }}>
                      {lv.label}
                    </span>
                    <span className="block text-[12px] font-bold" style={{ color: C.wolf }}>
                      {lv.sub}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 text-[15px] font-black" style={{ color: C.eel }}>
            Languages you can help with
          </div>
          <div className="flex flex-wrap gap-2 mt-1.5">
            {teachOptions.map((l) => {
              const active = roomTeaches.includes(l);
              return (
                <button
                  key={l}
                  onClick={() => {
                    playDuoSound('pop');
                    setRoomTeaches((t) => (t.includes(l) ? t.filter((x) => x !== l) : [...t, l]));
                  }}
                  className="px-3 py-1.5 rounded-xl border-2 text-[13px] font-black flex items-center gap-1.5"
                  style={{ borderColor: active ? C.feather : C.swan, background: active ? C.seaSponge : '#fff', color: active ? C.featherDark : C.wolf }}
                >
                  {active && <Check className="w-3.5 h-3.5" strokeWidth={4} />}
                  <CourseFlag code={l} width={20} className="mr-0.5" /> {LANGS[l].name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 mt-4 text-[12px] font-bold" style={{ color: C.wolf }}>
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: C.feather }} />
            <span className="flex-1">
              Avatar only, {voiceMode === 'synthetic' ? `synthetic voice (${synthVoice.label})` : 'real voice'}
            </span>
            <button
              className="font-black uppercase"
              style={{ color: C.macaw }}
              onClick={() => {
                setRoomStep(null);
                setSheet('edit');
              }}
            >
              Edit
            </button>
          </div>
          <button className="duo-btn duo-green w-full mt-3 py-3.5 text-[15px]" onClick={enterRoom}>
            Enter room
          </button>
        </div>
      </div>
    );
  };

  /* ---- Ringing (Lily) --------------------------------------------------------- */
  const RingingScreen = () => (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center text-white fade-in" style={{ background: 'linear-gradient(180deg,#3B2266 0%,#1E1236 100%)' }}>
      <div className="relative w-36 h-36">
        <span className="absolute inset-0 rounded-[40px] ring-pulse" style={{ background: C.beetle }} />
        <span className="absolute inset-0 rounded-[40px] ring-pulse" style={{ background: C.beetle, animationDelay: '.9s' }} />
        <div className="relative w-36 h-36 rounded-[40px] overflow-hidden border-4 border-white">
          <LilyAvatarSVG isCardIcon />
        </div>
      </div>
      <h2 className="text-[26px] font-black mt-8">Lily</h2>
      <p className="text-[15px] font-bold opacity-80 mt-1">Calling…</p>
      <button className="duo-btn duo-red mt-16 w-[72px] h-[72px] !rounded-full flex items-center justify-center" onClick={hangUp} aria-label="Cancel call">
        <PhoneOff className="w-8 h-8" strokeWidth={2.5} />
      </button>
    </div>
  );

  /* ---- In-call ------------------------------------------------------------------ */
  const CallScreen = () => {
    const options = node ? node.options : [];
    const canReply = !busy && !listening && Boolean(node);
    return (
      <div className="absolute inset-0 z-30 flex flex-col fade-in" style={{ background: '#E6DEFF' }}>
        {/* Lily stage */}
        <div className="absolute inset-x-0 top-[96px] h-[400px] flex items-center justify-center pointer-events-none">
          <div className="w-full h-full">
            <LilyAvatarSVG isSpeaking={partnerSpeaking} />
          </div>
        </div>

        {/* Top HUD */}
        <div className="relative z-10 pt-[58px] px-4 flex items-start justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-white rounded-full pl-2.5 pr-3 py-1.5 border-2" style={{ borderColor: 'rgba(0,0,0,.06)' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: C.cardinal }} />
              <span className="text-[13px] font-black tabular-nums" style={{ color: C.eel }}>
                {fmt(seconds)}
              </span>
              <EqBars active={partnerSpeaking} />
            </div>
            <div className="bg-white/95 rounded-2xl px-3 py-2 border-2" style={{ borderColor: 'rgba(0,0,0,.06)' }}>
              <div className="text-[16px] font-black leading-tight flex items-center gap-1.5" style={{ color: C.eel }}>
                Lily
                <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md text-white" style={{ background: C.beetle }}>
                  AI
                </span>
              </div>
              <div className="text-[12px] font-bold" style={{ color: C.wolf }}>
                <CourseFlag code={course.code} width={16} className="mr-1 -mt-0.5" />
                {course.name}
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              playDuoSound('pop');
              setShowTranslation((on) => !on);
            }}
            aria-pressed={showTranslation}
            aria-label="Show English translations"
            className="inline-flex items-center gap-1.5 rounded-full pl-2.5 pr-3 py-1.5 border-2 text-[12px] font-black uppercase tracking-wide transition-colors duration-200"
            style={
              showTranslation
                ? { background: C.macaw, borderColor: C.macawDark, color: '#fff' }
                : { background: '#fff', borderColor: 'rgba(0,0,0,.06)', color: C.wolf }
            }
          >
            <Languages className="w-4 h-4" strokeWidth={2.5} />
            English
          </button>
        </div>

        {/* Bottom panel */}
        <div className="mt-auto relative z-10 bg-white rounded-t-[28px] pt-3 pb-8 px-4 h-[472px] flex flex-col" style={{ boxShadow: '0 -6px 24px rgba(0,0,0,.08)' }}>
          {/* Self view: small, bottom-right corner, just above the panel */}
          <div
            className="absolute rounded-2xl overflow-hidden border-white shadow-lg"
            style={{
              right: 16,
              bottom: 'calc(100% + 12px)',
              width: 76,
              borderWidth: 3,
              borderStyle: 'solid',
              background: AVATAR_BG[avatarPreset]
            }}
          >
            <div className="relative" style={{ height: 70 }}>
              <PeerAvatar preset={avatarPreset} isSpeaking={meSpeaking} />
            </div>
            <div className="bg-white px-1 py-0.5 flex items-center justify-center gap-1 font-black uppercase" style={{ color: C.wolf, fontSize: 9 }}>
              <Mic className="w-3 h-3" /> You
            </div>
          </div>

          {/* Transcript */}
          <div
            ref={transcriptRef}
            className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2 pr-0.5"
          >
            {transcript.map((line) => {
              const me = line.who === 'me';
              const { main, sub } = splitSub(line.text);
              // Romanization always shows; English follows the toggle, under it.
              const { roman, english } = subParts(sub, me);
              const subColor = me ? C.macaw : C.wolf;
              return (
                <div key={line.id} className={`rise-in flex flex-col ${me ? 'items-end' : 'items-start'}`}>
                  <div
                    className="max-w-[86%] px-3 py-2 rounded-2xl border-2 text-[14px] font-bold leading-snug"
                    style={
                      me
                        ? { background: C.iguana, borderColor: C.blueJay, color: C.humpback, borderBottomRightRadius: 6 }
                        : { background: C.polar, borderColor: C.swan, color: C.eel, borderBottomLeftRadius: 6 }
                    }
                  >
                    {line.slow && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wide mr-1.5 align-[1px]" style={{ color: C.beetleDark }}>
                        <Turtle className="w-3.5 h-3.5" strokeWidth={2.5} /> Slower
                      </span>
                    )}
                    {main}
                    {roman && (
                      <div className="text-[12px] font-bold mt-0.5" style={{ color: subColor }}>
                        {roman}
                      </div>
                    )}
                    {english && showTranslation && (
                      <div className="text-[12px] font-bold mt-0.5" style={{ color: subColor, opacity: roman ? 0.8 : 1 }}>
                        {english}
                      </div>
                    )}
                  </div>
                  {line.tip && (
                    <span className="mt-1 inline-flex items-start gap-1 text-[12px] font-extrabold px-2 py-1 rounded-lg max-w-[86%]" style={{ background: '#FFF4CC', color: '#A37A00' }}>
                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-[1px]" /> {line.tip}
                    </span>
                  )}
                </div>
              );
            })}
            {listening && (
              <div className="flex justify-end">
                <div className="px-3 py-2 rounded-2xl border-2 text-[14px] font-black flex items-center gap-1.5" style={{ background: C.iguana, borderColor: C.blueJay, color: C.macaw }}>
                  Listening
                  <span className="dot">•</span>
                  <span className="dot" style={{ animationDelay: '.2s' }}>
                    •
                  </span>
                  <span className="dot" style={{ animationDelay: '.4s' }}>
                    •
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Replies: Lily's question decides what's on offer, and each choice
              changes where the chat goes. They stay visible (dimmed) on Lily's
              turn so the panel never jumps. */}
          <div className="mt-3 shrink-0">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: C.hare }}>
                {node ? 'Reply with' : phase === 'call' && transcript.length ? 'Call ending' : 'Lily is joining'}
              </span>
              <button
                onClick={askRepeat}
                disabled={!canReply}
                className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wide px-2 py-1 -my-1 rounded-lg transition-opacity duration-200"
                style={{ color: C.beetleDark, opacity: canReply ? 1 : 0.4 }}
              >
                <Turtle className="w-4 h-4" strokeWidth={2.5} /> Say it slower
              </button>
            </div>
            <div key={nodeId || 'none'} className="space-y-1.5 min-h-[164px]">
              {options.map((o, i) => {
                const { main, sub } = splitSub(o.say);
                const { roman, english } = subParts(sub, true);
                return (
                  <button
                    key={o.label}
                    disabled={!canReply}
                    onClick={() => userSays(o.say, o)}
                    className={`reply-option rise-in w-full text-left px-3 ${english ? 'py-[5px]' : 'py-[7px]'} rounded-xl border-2`}
                    style={{
                      borderColor: C.swan,
                      boxShadow: `0 3px 0 ${C.swan}`,
                      background: '#fff',
                      opacity: canReply ? 1 : 0.5,
                      animationDelay: `${i * 0.05}s`
                    }}
                  >
                    <div className="text-[14px] font-extrabold leading-snug truncate" style={{ color: C.eel }}>
                      {main}
                    </div>
                    {/* Chinese: pinyin, then English under it. Otherwise one line: romaji · intent. */}
                    <div className="text-[11px] font-bold leading-snug truncate" style={{ color: C.wolf }}>
                      {english ? roman : `${roman ? `${roman} · ` : ''}${o.label}`}
                    </div>
                    {english && (
                      <div className="text-[11px] font-bold leading-snug truncate" style={{ color: C.hare }}>
                        {english}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls: one primary action (talk), one mode switch, one exit.
              Speak is push-to-talk, so there's no separate mute. Typing swaps in
              for the Speak button rather than stacking a second input above it. */}
          <div className="flex items-start gap-3 mt-3 shrink-0">
            <div className="flex flex-col items-center gap-1 shrink-0">
              <button
                className="duo-btn duo-white w-[52px] h-[52px] flex items-center justify-center"
                style={{ color: C.eel }}
                onClick={() => {
                  playDuoSound('pop');
                  setKeyboardOpen((k) => !k);
                }}
                aria-label={keyboardOpen ? 'Switch to speaking' : 'Switch to typing'}
              >
                {keyboardOpen ? <Mic className="w-6 h-6" strokeWidth={2.5} /> : <Keyboard className="w-6 h-6" strokeWidth={2.5} />}
              </button>
              <span className="text-[11px] font-black uppercase tracking-wide" style={{ color: C.wolf }}>
                {keyboardOpen ? 'Speak' : 'Type'}
              </span>
            </div>

            {keyboardOpen ? (
              <form onSubmit={onTypedSubmit} className="flex-1 min-w-0 flex gap-2 rise-in">
                <input
                  autoFocus
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Type in ${course.name}…`}
                  className="flex-1 min-w-0 h-[52px] px-3.5 rounded-2xl border-2 text-[15px] font-bold outline-none"
                  style={{ borderColor: C.swan, background: C.polar, color: C.eel }}
                  onFocus={(e) => (e.target.style.borderColor = C.blueJay)}
                  onBlur={(e) => (e.target.style.borderColor = C.swan)}
                />
                <button
                  type="submit"
                  className={`duo-btn w-[52px] h-[52px] flex items-center justify-center shrink-0 ${input.trim() && canReply ? 'duo-green' : 'duo-disabled'}`}
                  disabled={!input.trim() || !canReply}
                  aria-label="Send"
                >
                  <Send className="w-5 h-5" strokeWidth={2.5} />
                </button>
              </form>
            ) : (
              <button
                className={`duo-btn flex-1 min-w-0 h-[52px] text-[15px] flex items-center justify-center gap-2 ${canReply ? 'duo-green' : 'duo-disabled'}`}
                disabled={!canReply}
                onClick={onSpeakPress}
              >
                <Mic className="w-5 h-5" strokeWidth={3} />
                {listening ? 'Listening' : busy ? "Lily's turn" : 'Tap to speak'}
              </button>
            )}

            <div className="flex flex-col items-center gap-1 shrink-0">
              <button className="duo-btn duo-red w-[52px] h-[52px] flex items-center justify-center" onClick={hangUp} aria-label="End call">
                <PhoneOff className="w-6 h-6" strokeWidth={2.5} />
              </button>
              <span className="text-[11px] font-black uppercase tracking-wide" style={{ color: C.cardinal }}>
                End
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  /* ---- Recap ------------------------------------------------------------------- */
  const RecapScreen = () => {
    const tiles = [
      { label: 'Time', value: fmt(seconds), color: C.macaw, icon: Clock },
      { label: 'Turns', value: stats.turns, color: C.feather, icon: MessageCircle },
      { label: 'New phrases', value: stats.phrases, color: C.bee, icon: Sparkles }
    ];
    return (
      <div className="absolute inset-0 z-30 bg-white flex flex-col items-center px-6 fade-in">
        <div className={`${learned.length ? 'mt-[84px]' : 'mt-[110px]'} relative`}>
          <div className={`${learned.length ? 'w-28 h-28' : 'w-36 h-36'} rounded-[32px] overflow-hidden border-4 pop-in`} style={{ borderColor: C.beetle, background: '#E6DEFF' }}>
            <LilyAvatarSVG isCardIcon />
          </div>
        </div>
        <h2 className={`text-[28px] font-black ${learned.length ? 'mt-5' : 'mt-6'} text-center`} style={{ color: C.bee, textShadow: `0 2px 0 ${C.beeDark}33` }}>
          {stats.turns >= 3 ? 'Great conversation!' : 'Nice start!'}
        </h2>

        <div className={`grid grid-cols-3 gap-2.5 w-full ${learned.length ? 'mt-5' : 'mt-7'}`}>
          {tiles.map(({ label, value, color, icon: Icon }, i) => (
            <div key={label} className="rounded-2xl overflow-hidden border-2 pop-in" style={{ borderColor: color, background: color, animationDelay: `${0.1 + i * 0.1}s` }}>
              <div className="text-[11px] font-black uppercase tracking-wider text-white text-center py-1">{label}</div>
              <div className="bg-white rounded-xl m-0.5 py-2.5 flex items-center justify-center gap-1.5">
                <Icon className="w-5 h-5" style={{ color }} strokeWidth={3} />
                <span className="text-[18px] font-black" style={{ color }}>
                  {value}
                </span>
              </div>
            </div>
          ))}
        </div>

        {learned.length > 0 && (
          <div className="w-full mt-6 pop-in" style={{ animationDelay: '.4s' }}>
            <div className="text-[13px] font-black uppercase tracking-wider mb-2" style={{ color: C.hare }}>
              Phrases to keep
            </div>
            <div className="space-y-2">
              {learned.slice(-3).map((tip) => (
                <div key={tip} className="flex items-start gap-2 rounded-xl px-3 py-2 text-[13px] font-extrabold leading-snug" style={{ background: '#FFF4CC', color: '#A37A00' }}>
                  <Sparkles className="w-4 h-4 shrink-0 mt-[1px]" /> {tip}
                </div>
              ))}
            </div>
          </div>
        )}

        <button className="duo-btn duo-green absolute bottom-12 left-6 right-6 py-3.5 text-[15px]" onClick={closeRecap}>
          Continue
        </button>
      </div>
    );
  };

  /* ========================================================================
     RENDER: PRESENTER PANEL + PHONE
     ======================================================================== */
  // On wide screens the panel is pinned to the left and always shown, and the phone stays centered.
  const PresenterPanel = () => (
    <aside
      className={`w-full max-w-[390px] lg:w-[380px] shrink-0 text-white rounded-3xl p-6 border-2 xl:fixed xl:left-6 xl:top-1/2 xl:-translate-y-1/2 xl:max-h-[calc(100vh-48px)] xl:overflow-y-auto no-scrollbar ${panelOpen && !liveChat ? '' : 'hidden xl:block'}`}
      style={{ background: C.nightCard, borderColor: C.nightBorder }}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full" style={{ background: C.feather }}>
          Group 2 · Prototype
        </span>
        <button onClick={() => setPanelOpen(false)} className="xl:hidden text-[12px] font-black uppercase tracking-wide flex items-center gap-1" style={{ color: '#8FA3AD' }}>
          Hide <span className="px-1.5 rounded border" style={{ borderColor: C.nightBorder }}>H</span>
        </button>
      </div>

      <h1 className="text-[30px] font-black leading-tight mt-4">Duo Talk</h1>
      <p className="text-[15px] font-bold mt-1.5 leading-snug" style={{ color: '#B9C7CE' }}>
        Speaking practice with real people, behind an avatar.
      </p>

      <div className="mt-5 p-4 rounded-2xl border-2" style={{ background: C.night, borderColor: C.nightBorder }}>
        <div className="text-[11px] font-black uppercase tracking-widest" style={{ color: C.bee }}>
          The problem
        </div>
        <p className="text-[13px] font-bold leading-relaxed mt-1.5" style={{ color: '#D5DEE2' }}>
          Scripted drills don't build conversational fluency, and learners have no safe way to practice with real people. 18–24-year-olds are Duolingo's
          largest group (31%) — and the most likely to want live practice.
        </p>
      </div>

      <div className="mt-5">
        <div className="text-[11px] font-black uppercase tracking-widest" style={{ color: C.mask }}>
          How it works
        </div>
        <ol className="mt-2 space-y-2.5">
          {[
            ['Tap Duo Talk', 'Call Lily, talk with a learner, or join a room.'],
            ['Avatar instead of a camera', 'Nobody sees your face.'],
            ['Voice changer', 'On by default. Switch to your real voice before a call.']
          ].map(([t, s], i) => (
            <li key={t} className="flex gap-3">
              <span className="w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-black shrink-0" style={{ background: C.nightBorder }}>
                {i + 1}
              </span>
              <span>
                <span className="block text-[14px] font-black leading-tight">{t}</span>
                <span className="block text-[13px] font-bold" style={{ color: '#8FA3AD' }}>
                  {s}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 pt-5 border-t-2" style={{ borderColor: C.nightBorder }}>
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-black uppercase tracking-widest" style={{ color: C.blueJay }}>
            Demo controls
          </div>
          <div className="flex gap-1">
            {COURSES.map((c, i) => (
              <button
                key={c.code}
                disabled={inCallFlow || inRoom}
                onClick={() => switchCourse(i)}
                className="px-2 py-1 rounded-lg text-[12px] font-black transition disabled:opacity-40"
                style={{ background: courseIdx === i ? C.macaw : C.night, color: '#fff' }}
                title={`${c.name} (${i + 1})`}
              >
                <CourseFlag code={c.code} width={18} className="mr-1" />{c.code}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 mt-3">
          {[
            { label: 'Call Lily', key: 'L', cls: 'duo-purple', on: startLily, disabled: phase !== 'idle' || inRoom },
            {
              label: 'Learner call',
              key: 'P',
              cls: 'duo-green',
              on: openLiveChat,
              disabled: phase !== 'idle' || inRoom || !!roomStep || !!sheet
            },
            { label: 'Join a room', key: 'R', cls: 'duo-super', on: openRooms, disabled: phase !== 'idle' || inRoom },
            {
              label: 'Reset locks',
              key: 'U',
              cls: 'duo-ghost-dark',
              on: resetLocks,
              disabled: (!subscribed && !warmedUp) || inRoom
            },
            {
              label: inRoom ? 'Leave room' : 'End call',
              key: 'Esc',
              cls: 'duo-ghost-dark',
              on: () => (inRoom ? roomExitRef.current && roomExitRef.current() : hangUp()),
              disabled: !(inRoom || (inCallFlow && phase !== 'recap'))
            }
          ].map(({ label, key, cls, on, disabled }) => (
            <button key={label} disabled={disabled} onClick={on} className={`duo-btn ${cls} py-2.5 text-[12px] flex items-center justify-center gap-2 disabled:opacity-35`}>
              {label}
              <span className="text-[10px] px-1.5 py-[1px] rounded-md bg-black/20 normal-case">{key}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 mt-3 p-3 rounded-2xl" style={{ background: C.night }}>
          <span>
            <span className="flex items-center gap-2 text-[13px] font-black">
              Demo mode
              <span className="text-[10px] px-1.5 py-[1px] rounded-md bg-black/20">D</span>
            </span>
            <span className="block text-[12px] font-bold leading-snug mt-0.5" style={{ color: '#8FA3AD' }}>
              Learner calls use a scripted partner. No mic or second device.
            </span>
          </span>
          <Toggle on={duosDemo} onChange={setDuosDemo} label="Demo mode" />
        </div>
        <p className="text-[12px] font-bold mt-3 leading-snug" style={{ color: '#8FA3AD' }}>
          In a room: tap the floor (or use arrow keys) to walk, Space to say hi / join / merge. People join, merge and drift apart on their own.
        </p>
      </div>
    </aside>
  );

  return (
    <div className={`duo-font min-h-screen w-full flex flex-col lg:flex-row items-center justify-center gap-8 p-5 overflow-x-hidden ${liveChat ? 'duos-active' : ''}`} style={{ background: C.night }}>
      <style>{STYLES}</style>

      {PresenterPanel()}

      {/* Phone */}
      <div style={{ width: PHONE_W * scale, height: PHONE_H * scale }} className="connect-phone shrink-0 relative">
        <div
          className="connect-frame absolute top-0 left-0 rounded-[56px] p-[11px]"
          style={{
            width: PHONE_W,
            height: PHONE_H,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            background: '#0B1114',
            boxShadow: '0 0 0 2px #2B3A41, 0 30px 80px rgba(0,0,0,.55)'
          }}
        >
          <div className="connect-screen relative w-full h-full rounded-[46px] overflow-hidden flex flex-col" style={{ clipPath: 'inset(0 round 46px)', isolation: 'isolate', background: phase === 'ringing' ? '#2B1A4D' : '#fff' }}>
            {liveChat ? (
              <div className="duos-frame-wrap h-full w-full bg-white" style={{ paddingTop: 50 }}>
                <div className="duos-statusbar">{StatusBar()}</div>
                <iframe ref={liveFrame} className="h-full w-full border-0 block" src={liveSrc} title="Live Character Chat" allow="microphone" />
                {sheet && IdentitySheet()}
              </div>
            ) : <>
            {StatusBar()}
            {TopStats()}
            <main className="flex-1 overflow-y-auto no-scrollbar bg-white">
              {tab === 'connect' && ConnectTab()}
              {tab === 'learn' && LearnTab()}
              {tab === 'safety' && SafetyTab()}
              {tab === 'profile' && ProfileTab()}
            </main>
            {NavBar()}

            {sheet && IdentitySheet()}
            {roomStep === 'paywall' && PaywallSheet()}
            {roomStep === 'setup' && RoomSetupSheet()}
            {inRoom && (
              <LivingRoom
                key={course.code}
                course={course}
                avatarPreset={avatarPreset}
                voiceMode={voiceMode}
                synthVoice={synthVoice}
                teaches={roomTeaches}
                level={roomLevel}
                exitRef={roomExitRef}
                onExit={exitRoom}
              />
            )}
            {phase === 'ringing' && RingingScreen()}
            {phase === 'call' && CallScreen()}
            {phase === 'recap' && RecapScreen()}

            {toast && (
              <div className={`absolute inset-x-0 flex justify-center pointer-events-none ${phase === 'call' ? 'bottom-[330px]' : 'top-[58px]'}`} style={{ zIndex: 70 }}>
                <div className="pop-in whitespace-nowrap px-4 py-2 rounded-full text-[13px] font-black text-white shadow-xl" style={{ background: C.eel }}>
                  {toast}
                </div>
              </div>
            )}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] rounded-full z-[70] pointer-events-none" style={{ background: inCallFlow && phase !== 'recap' && phase !== 'call' ? '#fff' : '#000' }} />
            </>}
          </div>
        </div>
      </div>

      {!panelOpen && !liveChat && (
        <button
          onClick={() => setPanelOpen(true)}
          className="xl:hidden fixed bottom-4 left-4 text-[12px] font-black uppercase tracking-wide px-3 py-2 rounded-xl border-2"
          style={{ color: '#8FA3AD', borderColor: C.nightBorder, background: C.nightCard }}
        >
          Presenter panel (H)
        </button>
      )}
    </div>
  );
}
