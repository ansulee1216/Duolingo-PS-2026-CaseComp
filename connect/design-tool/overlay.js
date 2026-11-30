// Design overlay: injected only by `npm run design` (Vite dev server).
// Option+D toggles. Pick an element, tweak it with live preview, Save writes the source file.

window.__designTool = true; // lets the Duos iframe expose its screen previews
const host = document.createElement('div');
host.id = 'design-tool';
document.documentElement.appendChild(host);
const root = host.attachShadow({ mode: 'open' });

root.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
  .hl, .sel { position: fixed; pointer-events: none; z-index: 2147483646; border-radius: 2px; }
  .hl { outline: 1.5px dashed #1CB0F6; background: #1cb0f614; }
  .sel { outline: 2px solid #CE82FF; }
  .hl[hidden], .sel[hidden] { display: none; }
  .tag { position: absolute; left: -2px; top: -20px; font: 600 11px/18px ui-monospace, monospace; color: #fff; background: #1CB0F6; padding: 0 6px; border-radius: 4px; white-space: nowrap; }
  .fab { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; display: flex; gap: 6px; align-items: center;
    padding: 8px 12px; border-radius: 999px; border: 1px solid #37464F; background: #202F36; color: #E5E5E5; font: 700 12px/1 system-ui; cursor: pointer; box-shadow: 0 6px 20px #0006; }
  .fab b { width: 8px; height: 8px; border-radius: 50%; background: #777; }
  .fab.on b { background: #58CC02; }
  .panel { position: fixed; top: 12px; right: 12px; bottom: 60px; width: 360px; z-index: 2147483647; display: flex; flex-direction: column;
    background: #131F24; color: #E5E5E5; border: 1px solid #37464F; border-radius: 14px; box-shadow: 0 20px 60px #0008; font-size: 12px; overflow: hidden;
    transform-origin: bottom right; animation: enter .2s cubic-bezier(.23, 1, .32, 1); }
  @keyframes enter { from { opacity: 0; transform: scale(.96); } }
  @media (prefers-reduced-motion: reduce) { .panel { animation: none; } }
  .panel[hidden] { display: none; }
  .panel.left { right: auto; left: 12px; transform-origin: bottom left; }
  header { display: flex; align-items: center; gap: 4px; padding: 8px; border-bottom: 1px solid #37464F; }
  header .tabs { display: flex; gap: 2px; flex: 1; min-width: 0; }
  header button { padding: 7px 8px; }
  button { font: 600 12px/1 system-ui; color: inherit; background: #202F36; border: 1px solid #37464F; border-radius: 8px; padding: 7px 10px; cursor: pointer; }
  button.primary { background: #58CC02; border-color: #58A700; color: #0b1a02; }
  button.ghost { background: transparent; border-color: transparent; }
  button.active { background: #37464F; }
  button:disabled { opacity: .4; cursor: default; }
  @media (hover: hover) and (pointer: fine) {
    button { transition: background-color .2s ease, opacity .2s ease; }
    button:not(:disabled):hover { background: #2B3A41; }
    button.primary:not(:disabled):hover { background: #61d906; }
  }
  .body { flex: 1; min-width: 0; overflow-x: hidden; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 12px; }
  .foot { display: flex; gap: 6px; padding: 8px; border-top: 1px solid #37464F; align-items: center; }
  .foot .msg { flex: 1; color: #8FA3AD; font-size: 11px; }
  .msg.err { color: #FF4B4B; } .msg.ok { color: #89E219; }
  h4 { margin: 0 0 6px; font-size: 10px; letter-spacing: .08em; text-transform: uppercase; color: #8FA3AD; }
  .row { display: flex; gap: 6px; align-items: center; }
  .src { font: 11px ui-monospace, monospace; color: #84D8FF; text-decoration: none; word-break: break-all; }
  .src:hover { text-decoration: underline; }
  textarea, input { width: 100%; font: 12px/1.45 ui-monospace, monospace; color: #F7F7F7; background: #0B1114; border: 1px solid #37464F; border-radius: 8px; padding: 6px 8px; outline: none; }
  textarea:focus, input:focus { border-color: #1CB0F6; }
  textarea { resize: vertical; min-height: 54px; }
  input.key { width: 38%; color: #CE82FF; }
  input[type=color] { width: 30px; height: 28px; padding: 2px; flex: none; }
  .dirty { border-color: #FFC800 !important; }
  .facts { display: grid; grid-template-columns: auto 1fr; gap: 3px 10px; font: 11px ui-monospace, monospace; color: #AFAFAF; }
  .facts span:nth-child(odd) { color: #777; }
  .sw { display: inline-block; width: 10px; height: 10px; border-radius: 3px; border: 1px solid #fff4; vertical-align: -1px; margin-right: 4px; }
  .hint { color: #777; font-size: 11px; line-height: 1.4; }
  .rule { border: 1px solid #37464F; border-radius: 10px; padding: 8px; display: flex; flex-direction: column; gap: 6px; }
  .rule code { font: 11px ui-monospace, monospace; color: #CE82FF; word-break: break-all; }
  .rule .media { color: #FFC800; }
  .rule.inactive { opacity: .55; }
  .token { display: flex; gap: 6px; align-items: center; }
  .token label { width: 96px; flex: none; font: 11px ui-monospace, monospace; color: #AFAFAF; }
  .empty { color: #777; text-align: center; padding: 30px 10px; line-height: 1.6; }
  button.primary kbd { background: #0b1a0222; border-color: #0b1a0233; color: #0b1a02; }
  .nav { display: flex; gap: 6px; align-items: center; position: sticky; z-index: 1; top: -10px; margin: -10px -10px 0; padding: 10px; background: #131F24; border-bottom: 1px solid #37464F; }
  .nav .cur { flex: 1; text-align: center; font-weight: 700; color: #fff; }
  .nav .cur small { display: block; font-weight: 500; color: #8FA3AD; font-size: 10px; margin-top: 2px; }
  .screens-pane { display: flex; flex-direction: column; gap: 12px; }
  .screens-pane[hidden] { display: none; }
  .screens { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 8px; }
  .screens h4 { grid-column: 1 / -1; margin: 6px 0 -4px; }
  .screens button { display: flex; flex-direction: column; gap: 6px; text-align: left; background: transparent; border-color: transparent; padding: 0; font-weight: 500; line-height: 1.3; }
  .screens button:not(:disabled):hover { background: transparent; }
  .thumb { position: relative; width: 100%; aspect-ratio: 390 / 844; border-radius: 12px; overflow: hidden; background: #0B1114; outline: 1px solid #37464F; }
  .thumb iframe { position: absolute; top: 0; left: 0; width: 1200px; height: 900px; border: 0; transform-origin: 0 0; pointer-events: none; opacity: 0; }
  .thumb.ready iframe { opacity: 1; transition: opacity .2s cubic-bezier(.215, .61, .355, 1); }
  .screens .label { padding: 0 2px; color: #AFAFAF; font-size: 11px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .screens button.current .thumb { outline: 2px solid #1CB0F6; }
  .screens button.current .label { color: #fff; font-weight: 700; }
  @media (hover: hover) and (pointer: fine) {
    .thumb { transition: outline-color .2s ease; }
    .screens button:hover .thumb { outline-color: #8FA3AD; }
    .screens button.current:hover .thumb { outline-color: #1CB0F6; }
  }
  kbd { font: 10px ui-monospace, monospace; background: #202F36; border: 1px solid #37464F; border-radius: 4px; padding: 1px 4px; }
</style>
<div class="hl" hidden><span class="tag"></span></div>
<div class="sel" hidden></div>
<button class="fab" title="Design tool (⌥D)"><b></b>Design</button>
<section class="panel" hidden>
  <header>
    <div class="tabs">
      <button data-tab="screens">Screens</button>
      <button data-tab="element" class="active">Element</button>
      <button data-tab="tokens">Tokens</button>
      <button data-tab="history">History</button>
    </div>
    <button class="pick" title="Pick an element (P)">Pick</button>
    <button class="ghost side" title="Move panel">⇆</button>
  </header>
  <div class="body"></div>
  <div class="foot">
    <span class="msg"></span>
    <button class="revert" disabled>Revert</button>
    <button class="primary save" disabled>Save <kbd>⌘S</kbd></button>
  </div>
</section>`;

const $ = s => root.querySelector(s);
const hl = $('.hl'), hlTag = $('.hl .tag'), selBox = $('.sel'), fab = $('.fab'), panel = $('.panel');
const body = $('.body'), msg = $('.msg'), saveBtn = $('.save'), revertBtn = $('.revert'), pickBtn = $('.pick');

const state = { screen: -1, duosNames: null, on: false, picking: false, tab: 'element', el: null, info: null, rules: [], dirty: new Map(), preview: [] };

// ---------------------------------------------------------------- utilities
const api = async (route, opts = {}) => {
  const res = await fetch('/__design/' + route, {
    method: opts.body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: opts.body && JSON.stringify(opts.body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? res.statusText);
  return data;
};
const h = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (v != null) n[k] = v;
  }
  n.append(...kids.flat().filter(k => k != null && k !== false));
  return n;
};
const say = (text, kind = '') => { msg.textContent = text; msg.className = 'msg ' + kind; };
const parseSrc = s => { const m = s?.match(/^(.*):(\d+):(\d+)$/); return m && { file: m[1], line: +m[2], col: +m[3] }; };
const ownedByTool = e => e.composedPath().includes(host);

// Rect of an element in top-window coordinates, through (scaled) same-origin iframes.
function topRect(el) {
  let r = el.getBoundingClientRect();
  r = { left: r.left, top: r.top, width: r.width, height: r.height };
  let win = el.ownerDocument.defaultView;
  while (win && win !== window && win.frameElement) {
    const fe = win.frameElement, fr = fe.getBoundingClientRect();
    const s = fr.width / (fe.offsetWidth || fr.width) || 1;
    r = { left: fr.left + (fe.clientLeft + r.left) * s, top: fr.top + (fe.clientTop + r.top) * s, width: r.width * s, height: r.height * s };
    win = fe.ownerDocument.defaultView;
  }
  return r;
}
const place = (box, el) => {
  const r = topRect(el);
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
};

// ---------------------------------------------------------------- picking (top doc + same-origin iframes)
const hooked = new WeakSet();
function hookDoc(doc) {
  if (!doc || hooked.has(doc)) return;
  hooked.add(doc);
  const block = e => { if (state.picking && !ownedByTool(e)) { e.preventDefault(); e.stopPropagation(); } };
  doc.addEventListener('mousemove', e => {
    if (!state.picking || ownedByTool(e)) return;
    const el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    if (!el || el === doc.documentElement) return;
    hl.hidden = false;
    place(hl, el);
    const src = parseSrc(el.closest('[data-dsrc]')?.dataset.dsrc);
    hlTag.textContent = el.tagName.toLowerCase() + (el.dataset?.dsrc ? '' : src ? ' ↑' : '') + (src ? `  ${src.file.split('/').pop()}:${src.line}` : '');
  }, true);
  for (const type of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart']) doc.addEventListener(type, block, true);
  doc.addEventListener('click', e => {
    if (!state.picking || ownedByTool(e)) return;
    block(e);
    const el = e.target.nodeType === 1 ? e.target : e.target.parentElement;
    setPicking(false);
    select(el);
  }, true);
  doc.addEventListener('keydown', onKey, true);
}
function hookFrames(doc = document) {
  for (const f of doc.querySelectorAll('iframe')) {
    if (!f.__designHooked) { f.__designHooked = true; f.addEventListener('load', () => { try { hookDoc(f.contentDocument); hookFrames(f.contentDocument); } catch {} }); }
    try { if (f.contentDocument?.readyState !== 'loading') { hookDoc(f.contentDocument); } } catch {}
  }
}
hookDoc(document);
new MutationObserver(() => hookFrames()).observe(document.documentElement, { childList: true, subtree: true });

function setPicking(on) {
  state.picking = on;
  pickBtn.classList.toggle('active', on);
  hl.hidden = true;
  document.documentElement.style.cursor = on ? 'crosshair' : '';
}
// Shift the page over so the panel sits beside the phone instead of on top of it.
function reserveSpace() {
  const html = document.documentElement.style;
  const left = panel.classList.contains('left');
  html.paddingRight = state.on && !left ? '384px' : '';
  html.paddingLeft = state.on && left ? '384px' : '';
  window.dispatchEvent(new Event('resize'));
}
function toggle(on = !state.on) {
  state.on = on;
  queueMicrotask(reserveSpace);
  fab.classList.toggle('on', on);
  panel.hidden = !on;
  if (!on) { setPicking(false); selBox.hidden = true; } else { setPicking(!state.el); render(); }
}
function onKey(e) {
  if (e.altKey && e.code === 'KeyD') { e.preventDefault(); toggle(); }
  if (!state.on) return;
  if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); save(); }
  if (e.key === 'Escape') { if (state.picking) setPicking(false); }
  const typing = e.composedPath().some(n => n.tagName === 'INPUT' || n.tagName === 'TEXTAREA');
  if (!typing && e.key === 'p' && !e.metaKey && !e.ctrlKey) setPicking(!state.picking);
  if (!typing && (e.key === '[' || e.key === ']')) { e.preventDefault(); stepScreen(e.key === ']' ? 1 : -1); }
}
fab.addEventListener('click', () => toggle());
pickBtn.addEventListener('click', () => setPicking(!state.picking));
$('.side').addEventListener('click', () => { panel.classList.toggle('left'); reserveSpace(); });
root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { state.tab = b.dataset.tab; render(); }));
saveBtn.addEventListener('click', () => save());
revertBtn.addEventListener('click', () => revert());

// keep selection box glued to the element while things move/scroll
(function loop() {
  if (state.on && state.el?.isConnected) { selBox.hidden = false; place(selBox, state.el); } else selBox.hidden = true;
  requestAnimationFrame(loop);
})();

// ---------------------------------------------------------------- selection
async function select(el) {
  if (!el) return;
  revertPreview();
  state.el = el;
  state.dirty.clear();
  state.info = null;
  state.rules = cssRulesFor(el);
  state.tab = 'element';
  say('');
  // Show declarations as written in the file (browsers rewrite #hex to rgb()).
  await Promise.all(state.rules.map(async r => {
    try { r.source = (await api(`css?href=${encodeURIComponent(r.sheet.href)}&selector=${encodeURIComponent(r.rule.selectorText)}&media=${encodeURIComponent(r.media)}`)).declarations; }
    catch { r.missing = true; }
  }));
  const src = parseSrc(el.dataset?.dsrc);
  if (src) {
    try { state.info = { src, ...(await api(`element?file=${encodeURIComponent(src.file)}&line=${src.line}&col=${src.col}`)) }; }
    catch (err) { say(err.message, 'err'); }
  }
  render();
}

// Matching rules from served stylesheet files (public/*.css), including ones inside @media.
function cssRulesFor(el) {
  const out = [];
  const win = el.ownerDocument.defaultView;
  const visit = (rules, sheet, media) => {
    for (const rule of rules) {
      if (rule instanceof win.CSSMediaRule) visit(rule.cssRules, sheet, rule.conditionText ?? rule.media.mediaText);
      else if (rule instanceof win.CSSStyleRule) {
        let hit = false;
        try { hit = el.matches(rule.selectorText); } catch {}
        if (hit) out.push({ rule, sheet, media, original: rule.style.cssText, active: !media || win.matchMedia(media).matches });
      }
    }
  };
  for (const sheet of el.ownerDocument.styleSheets) {
    if (!sheet.href || new URL(sheet.href).origin !== location.origin || !new URL(sheet.href).pathname.endsWith('.css')) continue;
    try { visit(sheet.cssRules, sheet, ''); } catch {}
  }
  // later rules usually win the cascade, so list them first; drop bare `*` resets
  return out.filter(r => r.rule.selectorText.trim() !== '*').reverse();
}

// ---------------------------------------------------------------- rendering
function render() {
  root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));
  // The screens pane stays in the DOM (hidden on other tabs) so its thumbnail iframes don't reload.
  for (const n of [...body.children]) if (n !== screensPane) n.remove();
  screensPane.hidden = state.tab !== 'screens';
  if (state.tab === 'screens') renderScreens();
  if (state.tab === 'element') renderElement();
  if (state.tab === 'tokens') renderTokens();
  if (state.tab === 'history') renderHistory();
  updateFoot();
}
function updateFoot() {
  const n = state.dirty.size;
  saveBtn.disabled = !n;
  revertBtn.disabled = !n;
  saveBtn.firstChild.textContent = n > 1 ? `Save ${n} ` : 'Save ';
}
const markDirty = (key, value, input) => {
  state.dirty.set(key, value);
  input?.classList.add('dirty');
  updateFoot();
};

function facts(el) {
  const cs = el.ownerDocument.defaultView.getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const sw = c => h('span', {}, h('i', { class: 'sw', style: `background:${c}` }), c);
  const box = p => ['Top', 'Right', 'Bottom', 'Left'].map(s => parseFloat(cs[p + s] ?? cs[p + s + 'Width'])).join(' ');
  const rows = [
    ['size', `${Math.round(r.width)} × ${Math.round(r.height)}`],
    ['font', `${cs.fontSize} / ${cs.lineHeight} · ${cs.fontWeight}`],
    ['family', cs.fontFamily.split(',')[0]],
    ['color', sw(cs.color)],
    ['bg', sw(cs.backgroundColor)],
    ['padding', box('padding')],
    ['margin', box('margin')],
    ['radius', cs.borderRadius],
  ];
  if (cs.display.includes('flex') || cs.display.includes('grid')) rows.push(['gap', cs.gap]);
  return h('div', { class: 'facts' }, rows.flatMap(([k, v]) => [h('span', {}, k), h('span', {}, v)]));
}

function renderElement() {
  const el = state.el;
  if (!el) {
    body.append(h('div', { class: 'empty' }, 'Click ', h('b', {}, 'Pick'), ' (or press ', h('kbd', {}, 'P'), ') then click anything in the app.', h('br'), 'Edits preview live; ', h('b', {}, 'Save'), ' writes the source file.'));
    return;
  }
  if (!el.isConnected) { body.append(h('div', { class: 'empty' }, 'That element is gone (re-rendered). Pick it again.')); return; }

  const info = state.info;
  const parent = el.parentElement;
  const owner = el.closest('[data-dsrc]');
  body.append(h('div', { class: 'row' },
    h('b', { style: 'font: 700 13px ui-monospace, monospace; color: #fff; flex: 1' }, `<${info?.tag ?? el.tagName.toLowerCase()}>`),
    parent && h('button', { title: 'Select parent', onclick: () => select(parent) }, '↑ Parent'),
    !info && owner && owner !== el && h('button', { title: 'Nearest element defined in JSX', onclick: () => select(owner) }, 'JSX owner'),
  ));
  if (info) {
    const { file, line, col } = info.src;
    body.append(h('a', { class: 'src', href: '#', onclick: e => { e.preventDefault(); fetch(`/__open-in-editor?file=${encodeURIComponent(`${file}:${line}:${col + 1}`)}`); } }, `${file}:${line}  ↗ open in editor`));
  }
  body.append(facts(el));

  if (info) {
    // className
    const cls = info.className;
    const ta = h('textarea', { value: cls.value, rows: Math.min(6, Math.ceil(cls.value.length / 42) + 1), placeholder: 'Tailwind classes…' });
    ta.addEventListener('input', () => {
      markDirty('className', ta.value, ta);
      if (cls.kind === 'literal' || cls.kind === 'none') previewAttr(el, 'class', ta.value);
    });
    body.append(h('div', {},
      h('h4', {}, 'className', { expr: ' · JS expression', template: ' · template string' }[cls.kind] ?? ''),
      ta,
      h('div', { class: 'hint' }, {
        expr: 'Edited as code. No live preview; Save to see it.',
        template: 'Leave ${…} parts as they are. No live preview; Save to see it.',
      }[cls.kind] ?? 'Live preview. A Tailwind class the file hasn’t used yet only renders after Save.'),
    ));

    // style={{…}}
    if (info.style.kind === 'expr') {
      body.append(h('div', {}, h('h4', {}, 'style'), h('div', { class: 'hint' }, `style={${info.style.value}} isn’t an object literal; open the file to edit it.`)));
    } else {
      const list = h('div', { style: 'display:flex; flex-direction:column; gap:4px' });
      const styleEdits = () => {
        const props = [...list.querySelectorAll('.row')].filter(r => r.dataset.key || r.querySelector('.key').value)
          .map(r => ({ key: r.dataset.key || r.querySelector('.key').value.trim(), source: r.querySelector('.val').value }));
        markDirty('style', props);
      };
      const addRow = (p, isNew = false) => {
        if (!p.key) { list.append(h('div', { class: 'hint' }, p.source)); return; }
        const key = h('input', { class: 'key', value: p.key, readOnly: !isNew, placeholder: 'fontSize' });
        const val = h('input', { class: 'val', value: p.source, placeholder: `'12px' or C.macaw` });
        const row = h('div', { class: 'row' }, key, val);
        if (!isNew) row.dataset.key = p.key;
        val.addEventListener('input', () => {
          val.classList.add('dirty');
          styleEdits();
          const k = key.value.trim();
          const lit = val.value.trim().match(/^(['"])(.*)\1$|^(-?[\d.]+)$/);
          if (k) previewStyle(el, k, lit ? (lit[2] ?? lit[3]) : val.value.trim() ? null : '');
        });
        key.addEventListener('input', styleEdits);
        list.append(row);
      };
      info.style.props.forEach(p => addRow(p));
      body.append(h('div', {},
        h('div', { class: 'row', style: 'justify-content: space-between' }, h('h4', {}, 'style'), h('button', { class: 'ghost', onclick: () => addRow({ key: '', source: '' }, true) }, '+ add')),
        list,
        h('div', { class: 'hint' }, 'Values are JS: quote strings (\'#fff\'), numbers are px, tokens like C.macaw work. Clear a value to remove it.'),
      ));
    }

    // text
    if (info.texts.length) {
      const wrap = h('div', {}, h('h4', {}, 'text'));
      for (const t of info.texts) {
        const input = h('input', { value: t.value });
        input.addEventListener('input', () => {
          const texts = state.dirty.get('texts') ?? [];
          state.dirty.set('texts', [...texts.filter(x => x.index !== t.index), { index: t.index, value: input.value }]);
          markDirty('texts', state.dirty.get('texts'), input);
          previewText(el, t, input.value);
        });
        wrap.append(input);
      }
      body.append(wrap);
    }
  }

  if (state.rules.length) {
    const wrap = h('div', { style: 'display:flex; flex-direction:column; gap:6px' }, h('h4', {}, 'CSS rules'));
    state.rules.forEach((r, i) => {
      const file = new URL(r.sheet.href).pathname;
      const ta = h('textarea', { value: r.source ?? r.rule.style.cssText.replace(/; /g, ';\n'), rows: Math.min(8, r.rule.style.length + 1) });
      ta.addEventListener('input', () => {
        markDirty('rule:' + i, ta.value, ta);
        state.preview.push(() => { r.rule.style.cssText = r.original; });
        r.rule.style.cssText = ta.value;
      });
      wrap.append(h('div', { class: 'rule' + (r.active ? '' : ' inactive') },
        h('div', {}, h('code', {}, r.rule.selectorText), r.media && h('code', { class: 'media' }, `  @media ${r.media}`), h('span', { class: 'hint' }, `  ${file}`)),
        ta));
    });
    body.append(wrap);
  } else if (!info) {
    body.append(h('div', { class: 'hint' }, 'No JSX source or stylesheet rule matches this element. Try ↑ Parent.'));
  }
}

// ---------------------------------------------------------------- screens
// The app (window.__designScreens) and the Duos iframe each expose { groups, go }.
// Duos screens are listed once the iframe has loaded; until then one entry opens it.
function screenList() {
  const app = window.__designScreens;
  if (!app) return [];
  const list = [];
  for (const [group, names] of Object.entries(app.groups)) {
    if (group === 'Duos') {
      for (const name of state.duosNames ?? ['Lobby']) list.push({ group, name, frame: true });
    } else for (const name of names) list.push({ group, name });
  }
  return list;
}
const duosFrame = () => document.querySelector('iframe[src^="/character-chat"]');
async function waitFor(fn, ms = 4000) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    const v = fn();
    if (v) return v;
    await new Promise(r => setTimeout(r, 50));
  }
  return null;
}
async function goScreen(index) {
  const list = screenList();
  const item = list[index];
  if (!item) return;
  revert();
  state.el = null;
  state.screen = index;
  try {
    if (item.frame) {
      if (!duosFrame()) window.__designScreens.go('Duos', 'Duos');
      const api = await waitFor(() => {
        try { return duosFrame()?.contentWindow?.__designScreens; } catch { return null; }
      });
      if (!api) throw new Error('Duos didn’t load. Is the backend running?');
      state.duosNames = api.groups.Duos;
      api.go('Duos', item.name);
      state.screen = screenList().findIndex(s => s.frame && s.name === item.name);
    } else {
      window.__designScreens.go(item.group, item.name);
    }
    say(`${item.group} · ${item.name}`);
  } catch (err) { say(err.message, 'err'); }
  if (state.tab === 'screens' || state.tab === 'element') render();
}
function stepScreen(dir) {
  const n = screenList().length;
  if (n) goScreen(state.screen < 0 ? 0 : (state.screen + dir + n) % n);
}

// Each card holds a live, scaled-down copy of the app opened on that screen (see preview.js).
// Cards are only ever inserted or removed, never moved, because moving an iframe reloads it.
const screenKey = item => `${item.group}/${item.name}`;
const screenCards = new Map();
const screenHeads = new Map();
const nav = { cur: h('div', { class: 'cur' }) };
const screensGrid = h('div', { class: 'screens' });
const screensEmpty = h('div', { class: 'empty' }, 'No screen map found. Is App.jsx running in dev mode?');
const screensPane = h('div', { class: 'screens-pane', hidden: true },
  h('div', { class: 'nav' },
    h('button', { title: 'Previous screen ([)', onclick: () => stepScreen(-1) }, '←'),
    nav.cur,
    h('button', { title: 'Next screen (])', onclick: () => stepScreen(1) }, '→'),
  ),
  screensGrid,
  h('div', { class: 'hint' }, 'Screens use sample data and stop any timers, so they stay put. Thumbnails update as you save. Pick an element on any screen to edit it.'),
);
body.append(screensPane);

function screenCard(item) {
  const key = screenKey(item);
  const src = `${location.pathname}?design-preview&group=${encodeURIComponent(item.group)}&screen=${encodeURIComponent(item.name)}`;
  const frame = h('iframe', { src, loading: 'lazy', tabIndex: -1, title: `${item.name} preview` });
  frame.setAttribute('aria-hidden', 'true');
  const thumb = h('div', { class: 'thumb' }, frame);
  let rect = null;
  const fit = () => {
    if (!rect || !thumb.clientWidth) return;
    const s = thumb.clientWidth / rect.width;
    frame.style.transform = `scale(${s}) translate(${-rect.left}px, ${-rect.top}px)`;
  };
  new ResizeObserver(fit).observe(thumb);
  frame.addEventListener('design-preview-ready', e => {
    rect = e.detail.rect;
    fit();
    thumb.classList.toggle('ready', Boolean(rect));
    if (e.detail.duosNames && !state.duosNames) { state.duosNames = e.detail.duosNames; renderScreens(); }
  });
  const label = h('span', { class: 'label' });
  const card = h('button', { onclick: () => goScreen(screenList().findIndex(s => screenKey(s) === key)) }, thumb, label);
  card.label = label;
  return card;
}

function renderScreens() {
  const list = screenList();
  screensEmpty.remove();
  if (!list.length) { screensPane.append(screensEmpty); }
  const keep = new Set();
  let prev = null;
  const put = (node) => {
    if (node.parentNode !== screensGrid) screensGrid.insertBefore(node, prev ? prev.nextSibling : screensGrid.firstChild);
    prev = node;
  };
  list.forEach((item, i) => {
    if (!screenHeads.has(item.group)) screenHeads.set(item.group, h('h4', {}, item.group));
    const head = screenHeads.get(item.group);
    if (!keep.has(head)) { keep.add(head); put(head); }
    const key = screenKey(item);
    if (!screenCards.has(key)) screenCards.set(key, screenCard(item));
    const card = screenCards.get(key);
    keep.add(card);
    put(card);
    card.classList.toggle('current', i === state.screen);
    card.label.textContent = item.frame && !state.duosNames ? 'Duos' : item.name;
    card.title = `${item.group} · ${item.name}`;
  });
  for (const n of [...screensGrid.children]) if (!keep.has(n)) n.remove();
  const cur = list[state.screen];
  nav.cur.replaceChildren(cur ? cur.name : 'Pick a screen', h('small', {}, cur ? `${cur.group} · ${state.screen + 1}/${list.length}` : `${list.length} screens · [ and ] to step`));
  if (cur && state.tab === 'screens') screenCards.get(screenKey(cur))?.scrollIntoView({ block: 'nearest' });
}

async function renderTokens() {
  body.append(h('div', { class: 'hint' }, 'The C palette in src/App.jsx. A change is saved right away and hot-reloads.'));
  let tokens;
  try { tokens = await api('tokens'); } catch (err) { say(err.message, 'err'); return; }
  if (state.tab !== 'tokens') return;
  for (const t of tokens) {
    const hex = /^#[0-9a-f]{6}$/i.test(t.value);
    const text = h('input', { value: t.value });
    const color = hex ? h('input', { type: 'color', value: t.value }) : null;
    const commit = async value => {
      if (value === t.value) return;
      try { await api('tokens', { body: { name: t.name, value } }); t.value = value; say(`Saved ${t.name} → ${value}`, 'ok'); }
      catch (err) { say(err.message, 'err'); }
    };
    color?.addEventListener('input', () => { text.value = color.value; });
    color?.addEventListener('change', () => commit(color.value));
    text.addEventListener('change', () => { if (color && /^#[0-9a-f]{6}$/i.test(text.value)) color.value = text.value; commit(text.value); });
    body.append(h('div', { class: 'token' }, h('label', {}, t.name), color, text));
  }
}

async function renderHistory() {
  const undo = h('button', { onclick: async () => {
    try {
      const r = await api('undo', { body: {} });
      say(r.label ? `Undid ${r.label}` : 'Nothing to undo', r.label ? 'ok' : '');
      if (r.file?.startsWith('public/')) setTimeout(() => location.reload(), 150);
      else render();
    } catch (err) { say(err.message, 'err'); }
  } }, 'Undo last save');
  body.append(h('div', { class: 'row' }, undo), h('div', { class: 'hint' }, 'Saves from this session, newest first. When you’re done, review with `git diff` and commit.'));
  try {
    const items = await api('history');
    if (state.tab !== 'history') return;
    body.append(items.length ? h('ol', { style: 'margin:0; padding-left:18px; line-height:1.7; font: 11px ui-monospace, monospace; color:#AFAFAF' }, items.map(i => h('li', {}, i)))
      : h('div', { class: 'empty' }, 'No saves yet.'));
  } catch (err) { say(err.message, 'err'); }
}

// ---------------------------------------------------------------- preview / save
function previewAttr(el, name, value) {
  const before = el.getAttribute(name);
  state.preview.push(() => before == null ? el.removeAttribute(name) : el.setAttribute(name, before));
  el.setAttribute(name, value);
}
function previewStyle(el, key, value) {
  if (value === null) return; // expression: can't evaluate here
  const prop = key.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
  const before = el.style.getPropertyValue(prop);
  state.preview.push(() => el.style.setProperty(prop, before));
  const unitless = /^(opacity|z-index|font-weight|line-height|flex|flex-grow|flex-shrink|order)$/.test(prop);
  el.style.setProperty(prop, /^-?[\d.]+$/.test(value) && !unitless ? value + 'px' : value);
}
function previewText(el, t, value) {
  const node = [...el.childNodes].find(n => n.nodeType === 3 && (n.__designOrig ?? n.nodeValue.trim()) === t.value);
  if (!node) return;
  if (node.__designOrig == null) {
    node.__designOrig = t.value;
    const before = node.nodeValue;
    state.preview.push(() => { node.nodeValue = before; delete node.__designOrig; });
  }
  node.nodeValue = node.nodeValue.replace(/\S[\s\S]*\S|\S/, value);
}
function revertPreview() {
  while (state.preview.length) state.preview.pop()();
}
function revert() {
  revertPreview();
  state.dirty.clear();
  say('Reverted');
  render();
}

let saving = false;
async function save() {
  if (saving || !state.dirty.size || !state.el) return;
  saving = true;
  say('Saving…');
  try {
    const changes = {};
    const ruleSaves = [];
    for (const [k, v] of state.dirty) {
      if (k.startsWith('rule:')) ruleSaves.push([state.rules[+k.slice(5)], v]);
      else changes[k] = v;
    }
    if (Object.keys(changes).length) {
      const { file, line, col } = state.info.src;
      await api('element', { body: { file, line, col, changes } });
    }
    for (const [r, decls] of ruleSaves) {
      await api('css', { body: { href: r.sheet.href, selector: r.rule.selectorText, media: r.media, declarations: decls } });
      r.original = r.rule.style.cssText;
      r.source = decls;
    }
    // CSS rules are already live in the CSSOM; drop their revert hooks so they stick.
    state.preview = [];
    state.dirty.clear();
    say('Saved. Hot-reloading…', 'ok');
    if (!Object.keys(changes).length) { say('Saved', 'ok'); render(); }
    else waitForHmr();
  } catch (err) {
    say(err.message, 'err');
  } finally {
    saving = false;
  }
}

// After a JSX save, Vite re-renders. Line numbers shift, so re-read data-dsrc from the same DOM node.
function waitForHmr() {
  let done = false;
  const refresh = () => {
    if (done) return;
    done = true;
    const el = state.el;
    if (el?.isConnected) select(el).then(() => say('Saved', 'ok'));
    else { render(); say('Saved. Element re-rendered, pick it again.', 'ok'); }
  };
  import.meta.hot?.on('vite:afterUpdate', () => setTimeout(refresh, 50));
  setTimeout(refresh, 1500);
}

if (sessionStorage.getItem('design-tool:on') === '1') toggle(true);
window.addEventListener('beforeunload', () => sessionStorage.setItem('design-tool:on', state.on ? '1' : '0'));
