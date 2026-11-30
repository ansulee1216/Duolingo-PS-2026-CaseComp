// Dev-only design tool. `npm run design` starts Vite with this plugin, which:
//  - tags every JSX element with data-dsrc="file:line:col" so the overlay can map DOM -> source
//  - serves /__design/* endpoints that rewrite source files (JSX attributes, text, tokens, CSS rules)
//  - starts server.js on a side port and proxies the Duos routes to it
// Nothing here runs in `vite build`, so production output is unchanged.
import { spawn } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import postcss from 'postcss';

const here = path.dirname(fileURLToPath(import.meta.url));
const connectDir = path.resolve(here, '..');
const repoDir = path.resolve(connectDir, '..');
const srcDir = path.join(connectDir, 'src');
const publicDir = path.join(repoDir, 'public');
const BACKEND_PORT = Number(process.env.DESIGN_BACKEND_PORT ?? 3001);

const proxied = [
  '/character-chat', '/style.css', '/connect-chat.css', '/app.js', '/voice.js', '/lily.png', '/zari.png',
  '/avatar-0.svg', '/avatar-1.svg', '/avatar-2.svg',
  '/nunito-latin-700-normal.woff2', '/nunito-latin-900-normal.woff2',
  '/join', '/poll', '/leave', '/signal', '/repeat', '/ready',
];

// ---------------------------------------------------------------------------
// Babel plugin: add data-dsrc to JSX elements (dev only)
export function dsrcBabelPlugin({ types: t }) {
  return {
    visitor: {
      JSXOpeningElement(p, state) {
        const file = state.filename;
        if (!file || !file.startsWith(srcDir) || !p.node.loc) return;
        const name = p.node.name;
        const isFragment = (t.isJSXIdentifier(name) && name.name === 'Fragment') ||
          (t.isJSXMemberExpression(name) && name.property.name === 'Fragment');
        if (isFragment) return;
        if (p.node.attributes.some(a => t.isJSXAttribute(a) && a.name.name === 'data-dsrc')) return;
        const rel = path.relative(connectDir, file);
        const { line, column } = p.node.loc.start;
        p.node.attributes.push(t.jsxAttribute(t.jsxIdentifier('data-dsrc'), t.stringLiteral(`${rel}:${line}:${column}`)));
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Helpers
const undoStack = [];

function resolveSource(rel) {
  const abs = path.resolve(connectDir, rel);
  if (!abs.startsWith(srcDir + path.sep)) throw httpError(400, 'File is outside connect/src');
  return abs;
}
function resolvePublicCss(href) {
  const name = new URL(href, 'http://x').pathname.replace(/^\//, '');
  const abs = path.resolve(publicDir, name);
  if (!abs.startsWith(publicDir + path.sep) || !abs.endsWith('.css')) throw httpError(400, 'Not a public stylesheet');
  return abs;
}
function httpError(status, message) { return Object.assign(new Error(message), { status }); }

async function saveFile(abs, before, after, label) {
  if (before === after) return false;
  undoStack.push({ abs, before, after, label });
  if (undoStack.length > 100) undoStack.shift();
  await writeFile(abs, after);
  return true;
}
function applyEdits(code, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].end > sorted[i - 1].start) throw httpError(400, 'Overlapping edits');
  }
  for (const e of sorted) code = code.slice(0, e.start) + e.text + code.slice(e.end);
  return code;
}
const parseJsx = code => parse(code, { sourceType: 'module', plugins: ['jsx'], errorRecovery: false });

function walk(node, visit) {
  if (!node || typeof node.type !== 'string') return;
  if (visit(node) === false) return;
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key === 'leadingComments' || key === 'trailingComments') continue;
    const value = node[key];
    if (Array.isArray(value)) value.forEach(v => walk(v, visit));
    else if (value && typeof value.type === 'string') walk(value, visit);
  }
}
function findElement(ast, line, col) {
  let found = null;
  walk(ast.program, n => {
    if (found) return false;
    if (n.type === 'JSXElement' && n.openingElement.loc.start.line === line && n.openingElement.loc.start.column === col) {
      found = n;
      return false;
    }
  });
  return found;
}
const attr = (el, name) => el.openingElement.attributes.find(a => a.type === 'JSXAttribute' && a.name.name === name);
const keyName = prop => prop.key.type === 'Identifier' ? prop.key.name : prop.key.value;
const isSafeKey = k => /^[A-Za-z_$][\w$]*$/.test(k);

function describeElement(code, el) {
  const src = n => code.slice(n.start, n.end);
  const out = { tag: src(el.openingElement.name), className: { kind: 'none', value: '' }, style: { kind: 'none', props: [] }, texts: [] };

  const cls = attr(el, 'className');
  if (cls?.value?.type === 'StringLiteral') out.className = { kind: 'literal', value: cls.value.value };
  else if (cls?.value?.expression?.type === 'TemplateLiteral') out.className = { kind: 'template', value: code.slice(cls.value.expression.start + 1, cls.value.expression.end - 1) };
  else if (cls?.value?.type === 'JSXExpressionContainer') out.className = { kind: 'expr', value: src(cls.value.expression) };

  const style = attr(el, 'style');
  const obj = style?.value?.expression;
  if (obj?.type === 'ObjectExpression') {
    out.style.kind = 'object';
    out.style.props = obj.properties.map(p => p.type === 'ObjectProperty' && !p.computed
      ? { key: keyName(p), source: src(p.value), literal: ['StringLiteral', 'NumericLiteral'].includes(p.value.type) ? p.value.value : null }
      : { key: null, source: src(p), literal: null });
  } else if (style) {
    out.style = { kind: 'expr', value: src(style.value.expression ?? style.value), props: [] };
  }

  el.children.forEach((c, index) => {
    if (c.type === 'JSXText' && c.value.trim()) out.texts.push({ index, value: c.value.trim() });
  });
  return out;
}

// Insert a new attribute right after the last existing attribute / tag name.
function attrInsertPoint(el) {
  const o = el.openingElement;
  const last = o.attributes.filter(a => !(a.type === 'JSXAttribute' && a.name.name === 'data-dsrc')).at(-1);
  return (last ?? o.name).end;
}

function elementEdits(code, el, changes) {
  const edits = [];
  if (changes.className !== undefined) {
    const cls = attr(el, 'className');
    const v = changes.className;
    if (!cls) {
      if (v.trim()) edits.push({ start: attrInsertPoint(el), end: attrInsertPoint(el), text: ` className=${jsxString(v)}` });
    } else if (cls.value.type === 'StringLiteral') {
      edits.push({ start: cls.value.start, end: cls.value.end, text: jsxString(v) });
    } else if (cls.value.expression.type === 'TemplateLiteral') {
      const e = cls.value.expression;
      edits.push({ start: e.start + 1, end: e.end - 1, text: v.replace(/`/g, '\\`') });
    } else {
      const e = cls.value.expression;
      edits.push({ start: e.start, end: e.end, text: v });
    }
  }

  if (changes.style) {
    const style = attr(el, 'style');
    const obj = style?.value?.expression;
    const wanted = changes.style.filter(p => p.key);
    if (!style) {
      const body = wanted.filter(p => p.source.trim()).map(p => `${isSafeKey(p.key) ? p.key : JSON.stringify(p.key)}: ${p.source}`).join(', ');
      if (body) edits.push({ start: attrInsertPoint(el), end: attrInsertPoint(el), text: ` style={{ ${body} }}` });
    } else if (obj?.type === 'ObjectExpression') {
      const props = obj.properties;
      const removed = new Set();
      for (const w of wanted) {
        const idx = props.findIndex(p => p.type === 'ObjectProperty' && !p.computed && keyName(p) === w.key);
        if (idx === -1) continue;
        const p = props[idx];
        if (!w.source.trim()) removed.add(idx);
        else if (code.slice(p.value.start, p.value.end) !== w.source) edits.push({ start: p.value.start, end: p.value.end, text: w.source });
      }
      // removals: take the following comma/whitespace with the property
      for (const idx of removed) {
        const p = props[idx];
        if (idx < props.length - 1) edits.push({ start: p.start, end: props[idx + 1].start, text: '' });
        else if (idx > 0 && !removed.has(idx - 1)) edits.push({ start: props[idx - 1].end, end: p.end, text: '' });
        else edits.push({ start: p.start, end: p.end, text: '' });
      }
      const additions = wanted.filter(w => w.source.trim() && !props.some(p => p.type === 'ObjectProperty' && !p.computed && keyName(p) === w.key));
      if (additions.length) {
        const text = additions.map(p => `${isSafeKey(p.key) ? p.key : JSON.stringify(p.key)}: ${p.source}`).join(', ');
        const lastKept = props.filter((_, i) => !removed.has(i)).at(-1);
        if (lastKept) edits.push({ start: lastKept.end, end: lastKept.end, text: `, ${text}` });
        else edits.push({ start: obj.start + 1, end: obj.start + 1, text: ` ${text} ` });
      }
    } else {
      throw httpError(400, 'style is not an object literal; edit it in code');
    }
  }

  for (const t of changes.texts ?? []) {
    const node = el.children[t.index];
    if (node?.type !== 'JSXText') continue;
    const lead = node.value.match(/^\s*/)[0];
    const trail = node.value.match(/\s*$/)[0];
    const safe = /[{}<>]/.test(t.value) ? `{${JSON.stringify(t.value)}}` : t.value;
    edits.push({ start: node.start, end: node.end, text: lead + safe + trail });
  }
  return edits;
}
const jsxString = v => v.includes('"') ? `{${JSON.stringify(v)}}` : `"${v}"`;

function findTokens(ast) {
  let obj = null;
  walk(ast.program, n => {
    if (obj) return false;
    if (n.type === 'VariableDeclarator' && n.id.name === 'C' && n.init?.type === 'ObjectExpression') { obj = n.init; return false; }
  });
  return obj;
}

// CSS: browsers normalise selectors (quotes, spaces), so compare loosely.
const normSel = s => s.replace(/["']/g, '').replace(/\s+/g, ' ').replace(/\s*([>+~,])\s*/g, '$1').trim();
const normMedia = s => (s ?? '').replace(/\s+/g, ' ').replace(/\(\s*/g, '(').replace(/\s*\)/g, ')').replace(/\s*:\s*/g, ':').trim();

// ---------------------------------------------------------------------------
async function handle(req, res, url) {
  const route = url.pathname.replace('/__design/', '');
  const body = req.method === 'POST' ? JSON.parse(await new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => r(d || '{}')); })) : {};

  if (route === 'element') {
    const q = req.method === 'GET' ? Object.fromEntries(url.searchParams) : body;
    const abs = resolveSource(q.file);
    const code = await readFile(abs, 'utf8');
    const el = findElement(parseJsx(code), Number(q.line), Number(q.col));
    if (!el) throw httpError(404, 'Element not found in source (file changed?). Reselect it.');
    if (req.method === 'GET') return describeElement(code, el);
    const next = applyEdits(code, elementEdits(code, el, body.changes));
    parseJsx(next); // refuse to write anything that no longer parses
    return { changed: await saveFile(abs, code, next, `${q.file}:${q.line}`) };
  }

  if (route === 'tokens') {
    const abs = path.join(srcDir, 'App.jsx');
    const code = await readFile(abs, 'utf8');
    const obj = findTokens(parseJsx(code));
    if (!obj) throw httpError(404, 'No `const C = {…}` token object found');
    if (req.method === 'GET') {
      return obj.properties.filter(p => p.value.type === 'StringLiteral').map(p => ({ name: keyName(p), value: p.value.value }));
    }
    const prop = obj.properties.find(p => keyName(p) === body.name && p.value.type === 'StringLiteral');
    if (!prop) throw httpError(404, 'Unknown token');
    const next = applyEdits(code, [{ start: prop.value.start, end: prop.value.end, text: `'${body.value.replace(/'/g, "\\'")}'` }]);
    return { changed: await saveFile(abs, code, next, `token ${body.name}`) };
  }

  if (route === 'css') {
    const q = req.method === 'GET' ? Object.fromEntries(url.searchParams) : body;
    const abs = resolvePublicCss(q.href);
    const code = await readFile(abs, 'utf8');
    const root = postcss.parse(code);
    let target = null;
    root.walkRules(rule => {
      if (target || normSel(rule.selector) !== normSel(q.selector)) return;
      const parent = rule.parent.type === 'atrule' ? rule.parent.params : '';
      if (normMedia(parent) === normMedia(q.media)) target = rule;
    });
    if (!target) throw httpError(404, `Couldn't find "${q.selector}" in ${path.basename(abs)}`);
    if (req.method === 'GET') return { declarations: target.nodes.filter(n => n.type === 'decl').map(d => `${d.prop}: ${d.value}${d.important ? ' !important' : ''};`).join('\n') };
    const decls = postcss.parse(`a{${body.declarations}}`).first.nodes;
    const oneLine = !target.toString().includes('\n');
    target.removeAll();
    decls.forEach(d => target.append(d.clone({ raws: oneLine ? { before: ' ' } : { before: '\n  ' } })));
    target.raws.semicolon = true;
    target.raws.after = oneLine ? ' ' : '\n';
    return { changed: await saveFile(abs, code, root.toString(), `${path.basename(abs)} ${body.selector}`) };
  }

  if (route === 'undo' && req.method === 'POST') {
    const last = undoStack.pop();
    if (!last) return { label: null };
    const current = await readFile(last.abs, 'utf8');
    if (current !== last.after) throw httpError(409, `${path.basename(last.abs)} changed since that edit; undo with git instead`);
    await writeFile(last.abs, last.before);
    return { label: last.label, file: path.relative(repoDir, last.abs) };
  }

  if (route === 'history') return undoStack.map(e => e.label).reverse();
  throw httpError(404, 'Unknown design route');
}

// ---------------------------------------------------------------------------
export default function designTool() {
  let backend;
  return {
    name: 'design-tool',
    apply: 'serve',
    config() {
      const target = `http://127.0.0.1:${BACKEND_PORT}`;
      return { server: { proxy: Object.fromEntries(proxied.map(p => [p, { target }])) } };
    },
    configureServer(server) {
      const env = { ...process.env, PORT: String(BACKEND_PORT), HOST: '127.0.0.1' };
      delete env.DUOS_DEMO_PASSWORD;
      delete env.RENDER;
      backend = spawn(process.execPath, ['--watch', path.join(repoDir, 'server.js')], { env, stdio: 'inherit' });
      const stop = () => backend?.kill();
      process.once('exit', stop);
      server.httpServer?.once('close', stop);

      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        if (!url.pathname.startsWith('/__design/')) return next();
        try {
          const data = await handle(req, res, url);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(data));
        } catch (error) {
          res.writeHead(error.status ?? 500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: error.message }));
        }
      });
    },
    transformIndexHtml() {
      // Screen thumbnails load the app with ?design-preview; those get the silent preview script instead of the overlay.
      const entry = `import(new URLSearchParams(location.search).has('design-preview') ? '/design-tool/preview.js' : '/design-tool/overlay.js');`;
      return [{ tag: 'script', attrs: { type: 'module' }, children: entry, injectTo: 'body' }];
    },
  };
}
