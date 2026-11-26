/* ============================================================
   23 — Give learners a rival

   The rival is the person conducting the interview.

   Four things the chair came in to settle, and a pen. Answer with
   something checkable and they take it and move on. Answer with
   something true and unusable and they do not move on at all —
   they come straight back at the same thing, harder, and if you
   dodge it twice it goes in the notes. Overclaim and they test the
   claim against the paperwork in front of them.

   Their notepad is on screen throughout, filling in as they decide
   things about you. That is the thing being practised: reading
   what the person opposite has already concluded, from the pen,
   the pause and the follow-up.

   No Three.js and no WebGL: one <canvas>, one 2D context, scaled
   as a single piece into whatever room the overlay leaves it. The
   chair's face is driven by two numbers and knows nothing about
   which answer produced them.
   ============================================================ */

import { el, showResult, hideLoading } from '../../shared/ui.js';
import { createBridge } from '../../shared/embed.js';
import {
  meta, chair, topics, rules, ui, result,
  palette as P, view, timing,
} from './content.js';

const bridge = createBridge('rival');
const TAU = Math.PI * 2;

/* Hoisted on purpose: used while the module is still starting up. */
function font(weight, size, style = '') {
  return `${style} ${weight} ${size}px ${view.fontFamily}`.trim();
}
function clamp(v, lo = 0, hi = 1) { return Math.max(lo, Math.min(hi, v)); }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
function lerp(a, b, t) { return a + (b - a) * t; }

/* ============================================================
   Canvas
   ============================================================ */
const stageEl = document.getElementById('stage');
const canvas = document.createElement('canvas');
stageEl.append(canvas);
const ctx = canvas.getContext('2d');

let dpr = 1;
let cssW = 1;
let cssH = 1;

function resizeCanvas() {
  const r = stageEl.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  cssW = Math.max(1, r.width);
  cssH = Math.max(1, r.height);
  const w = Math.round(cssW * dpr);
  const h = Math.round(cssH * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  regionDirty = true;
}

const topbarEl = document.getElementById('topbar');
const bottomEl = document.getElementById('bottom');

let region = { x: 0, y: 0, w: view.board.w, h: view.board.h };
let regionDirty = true;
let placed = { s: 1, ox: 0, oy: 0 };

function measureRegion() {
  regionDirty = false;
  const pad = 12;
  const top = topbarEl.getBoundingClientRect();
  const bot = bottomEl.getBoundingClientRect();
  const y = top.bottom + pad;
  region = {
    x: 16, y,
    w: Math.max(view.minRegion.w, cssW - 32),
    h: Math.max(view.minRegion.h, bot.top - pad - y),
  };
}

function place() {
  if (regionDirty) measureRegion();
  const s = Math.min(region.w / view.board.w, region.h / view.board.h, view.maxScale);
  placed = {
    s,
    ox: region.x + (region.w - view.board.w * s) / 2,
    oy: region.y + (region.h - view.board.h * s) / 2,
  };
  return placed;
}

new ResizeObserver(() => resizeCanvas()).observe(stageEl);
new ResizeObserver(() => { regionDirty = true; }).observe(bottomEl);
window.addEventListener('resize', resizeCanvas);
document.fonts?.ready?.then(() => { regionDirty = true; });

/* ============================================================
   State

   `marks` is what the chair has settled about you, one per topic:
   'open' until asked, then 'good' or 'doubt'.
   ============================================================ */
const state = {
  phase: 'intro',        // intro | ask | probe | done
  topic: 0,
  marks: topics.map(() => 'open'),
  probed: 0,             // how many times they came back at you
  said: '',              // their current line
  shown: 0,
  typing: false,
  reaction: '',          // what their pen did
  penAt: 0,
  busy: false,
  run: 0,
};

/* warmth: how much they like what they are hearing.
   pressure: how hard they are leaning on you right now. */
const face = { warmth: 0.4, pressure: 0.25 };
let faceFrom = { ...face };
let faceTo = { ...face };
let faceAt = 0;

function setFace(warmth, pressure) {
  faceFrom = { ...face };
  faceTo = { warmth: clamp(warmth), pressure: clamp(pressure) };
  faceAt = performance.now();
}
function tickFace(now) {
  const p = faceAt ? easeOut(clamp((now - faceAt) / timing.faceMs)) : 1;
  face.warmth = lerp(faceFrom.warmth, faceTo.warmth, p);
  face.pressure = lerp(faceFrom.pressure, faceTo.pressure, p);
}

function current() { return topics[state.topic]; }
function options() {
  const t = current();
  return state.phase === 'probe' ? t.probe.options : t.options;
}

/* ============================================================
   Shape and text primitives
   ============================================================ */
function rounded(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
}
function fillRounded(x, y, w, h, r, colour) {
  if (w <= 0 || h <= 0) return;
  rounded(x, y, w, h, r);
  ctx.fillStyle = colour;
  ctx.fill();
}
function strokeRounded(x, y, w, h, r, colour, width = 1.5) {
  if (w <= 0 || h <= 0) return;
  rounded(x, y, w, h, r);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
function disc(x, y, r, colour) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  ctx.fillStyle = colour;
  ctx.fill();
}
function ring(x, y, r, colour, width) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), 0, TAU);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}
function oval(x, y, rx, ry, colour) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  ctx.fillStyle = colour;
  ctx.fill();
}
function write(str, x, y, { size = 13, weight = 700, colour = P.ink, align = 'left', style = '' } = {}) {
  ctx.font = font(weight, size, style);
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}
function wrap(str, max, size, weight) {
  ctx.font = font(weight, size);
  const out = [];
  let line = '';
  for (const word of String(str).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) { out.push(line); line = word; }
    else line = next;
  }
  if (line) out.push(line);
  return out;
}
function writeFit(str, x, y, max, opts = {}) {
  ctx.font = font(opts.weight ?? 700, opts.size ?? 13, opts.style ?? '');
  let s = String(str);
  if (ctx.measureText(s).width > max) {
    while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
    s = `${s}…`;
  }
  write(s, x, y, opts);
}
function tick(cx, cy, size, colour, width) {
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.52, cy + size * 0.04);
  ctx.lineTo(cx - size * 0.14, cy + size * 0.42);
  ctx.lineTo(cx + size * 0.54, cy - size * 0.38);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/* ============================================================
   The chair

   Two numbers, one face. Warmth lifts the mouth and softens the
   brows; pressure narrows the eyes, drops the inner brow and leans
   them forward over the desk.
   ============================================================ */
let blinkAt = 0;

function drawChair(now) {
  const R = view.room;
  const h = view.board.h - R.y * 2;
  fillRounded(R.x, R.y, R.w, h, 16, P.paper);
  strokeRounded(R.x, R.y, R.w, h, 16, P.line, 1.5);

  const w = face.warmth;
  const pr = face.pressure;
  const lean = pr * 9;
  const sway = Math.sin(now / 1500) * 1.2;

  /* shoulders, suit, collar */
  ctx.save();
  ctx.translate(R.cx + sway * 0.4, R.cy + 112 + lean * 0.4);
  fillRounded(-16, -44, 32, 52, 11, P.skinShade);
  ctx.beginPath();
  ctx.roundRect(-82, -6, 164, 118, [60, 60, 14, 14]);
  ctx.fillStyle = P.suit;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.lineTo(0, 40);
  ctx.lineTo(26, -6);
  ctx.quadraticCurveTo(0, 10, -26, -6);
  ctx.closePath();
  ctx.fillStyle = P.shirt;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, 6);
  ctx.lineTo(6, 6);
  ctx.lineTo(3, 40);
  ctx.lineTo(-3, 40);
  ctx.closePath();
  ctx.fillStyle = P.suitDark;
  ctx.fill();
  ctx.restore();

  /* head */
  ctx.save();
  ctx.translate(R.cx + sway, R.cy + lean * 0.5);
  oval(0, -2, R.r + 8, R.r + 10, P.hair);
  oval(-R.r + 6, 8, 8, 12, P.skinShade);
  oval(R.r - 6, 8, 8, 12, P.skinShade);
  oval(0, 2, R.r - 6, R.r + 2, P.skin);
  ctx.beginPath();
  ctx.ellipse(0, -R.r + 22, R.r - 6, 26, 0, Math.PI, TAU);
  ctx.fillStyle = P.hairLight;
  ctx.fill();

  /* eyes — pressure narrows them */
  const blinking = (now - blinkAt) % timing.blinkEveryMs < timing.blinkMs;
  const open = blinking ? 0.08 : clamp(1 - pr * 0.4, 0.3, 1);
  for (const sx of [-1, 1]) {
    const ex = sx * 21;
    oval(ex, -4, 10.5, 8.5 * open, '#FFFFFF');
    disc(ex + sx * 1.4, -4, 4.8, P.eye);
    if (open > 0.4) disc(ex + sx * 1.4 + 1.5, -5.6, 1.5, '#FFFFFF');
    ctx.beginPath();
    ctx.ellipse(ex, -4 - 8.5 * open, 10.5, 6, 0, 0, Math.PI, true);
    ctx.fillStyle = P.skin;
    ctx.fill();
  }

  /* brows — down and in under pressure, level and lifted when warm */
  for (const sx of [-1, 1]) {
    const bx = sx * 21;
    const inner = -19 + pr * 8 - w * 3;
    const outer = -22 - w * 2 + pr * 2;
    ctx.beginPath();
    ctx.moveTo(bx - sx * 13, outer);
    ctx.quadraticCurveTo(bx, inner - 4, bx + sx * 12, inner);
    ctx.strokeStyle = P.hair;
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.lineCap = 'butt';

  /* mouth */
  const curve = (w - 0.45) * 16;
  ctx.beginPath();
  ctx.moveTo(-16, 28 - curve * 0.25);
  ctx.quadraticCurveTo(0, 28 + curve, 16, 28 - curve * 0.25);
  ctx.strokeStyle = P.mouth;
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.restore();

  /* the desk, the pad, and the pen that keeps moving */
  const dy = R.deskY;
  fillRounded(R.x + 24, dy, R.w - 48, h - (dy - R.y) - 20, 10, P.desk);
  fillRounded(R.x + 24, dy, R.w - 48, 10, 5, P.deskDark);
  fillRounded(R.cx - 70, dy + 24, 140, 70, 6, P.pad);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = P.padLine;
    ctx.fillRect(R.cx - 58, dy + 40 + i * 14, 116, 1.4);
  }
  const writing = state.penAt && now - state.penAt < timing.penMs;
  const pen = writing ? Math.sin((now - state.penAt) / 60) * 5 : 0;
  ctx.save();
  ctx.translate(R.cx + 34 + pen, dy + 56);
  ctx.rotate(-0.5);
  fillRounded(-3, -26, 6, 34, 3, P.pen);
  ctx.restore();

  write(meta.roomLabel.toUpperCase(), R.x + 24, R.y + 28, { size: 9.5, weight: 800, colour: P.faint });
  write(chair.role, R.x + 24, R.y + 48, { size: 15, weight: 800, colour: P.ink });
  writeFit(chair.line, R.x + 24, R.y + 66, R.w - 48, { size: 11, weight: 600, colour: P.faint });

  /* what they just said, in a bubble beside them */
  const bx = R.x + 300;
  const bw = R.w - 324;
  const text = state.said.slice(0, state.shown) || ' ';
  const lines = wrap(text, bw - 28, 14, 600);
  const bh = 30 + lines.length * 20;
  fillRounded(bx, R.cy - 60, bw, bh, 14, P.bubbleThem);
  strokeRounded(bx, R.cy - 60, bw, bh, 14, P.line, 1.5);
  write(meta.askLabel.toUpperCase(), bx + 14, R.cy - 42, { size: 9, weight: 800, colour: P.faint });
  lines.forEach((l, i) => {
    write(l, bx + 14, R.cy - 22 + i * 20, { size: 14, weight: 600, colour: P.ink });
  });

  /* and what the pen did about it */
  if (state.reaction) {
    const rl = wrap(state.reaction, bw - 28, 12.5, 600);
    const ry = R.cy - 60 + bh + 12;
    fillRounded(bx, ry, bw, 20 + rl.length * 17, 11, P.soft);
    fillRounded(bx, ry, 3.5, 20 + rl.length * 17, 2, P.amberInk);
    rl.forEach((l, i) => {
      write(l, bx + 15, ry + 24 + i * 17, { size: 12.5, weight: 600, colour: P.dim, style: 'italic' });
    });
  }
}

/* ============================================================
   The notepad
   ============================================================ */
function drawPad() {
  const D = view.pad;
  const h = view.board.h - D.y * 2;
  fillRounded(D.x, D.y, D.w, h, 16, P.pad);
  strokeRounded(D.x, D.y, D.w, h, 16, P.padLine, 1.5);

  write(meta.notesLabel.toUpperCase(), D.x + 18, D.y + 28, { size: 9.5, weight: 800, colour: '#A2977A' });

  topics.forEach((t, i) => {
    const y = D.y + D.top + 10 + i * (D.rowH + D.gap);
    const x = D.x + 12;
    const w = D.w - 24;
    const mark = state.marks[i];
    const live = i === state.topic && state.phase !== 'done' && state.phase !== 'intro';

    fillRounded(x, y, w, D.rowH, 11,
      mark === 'good' ? P.mintTint : mark === 'doubt' ? P.redTint : live ? P.blueSoft : '#FBF8ED');
    if (live) strokeRounded(x, y, w, D.rowH, 11, P.blue, 1.6);

    const mx = x + 26;
    const my = y + 26;
    if (mark === 'good') {
      disc(mx, my, 12, P.mintInk);
      tick(mx, my, 7, '#fff', 2);
    } else if (mark === 'doubt') {
      disc(mx, my, 12, P.redInk);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx - 4, my - 4); ctx.lineTo(mx + 4, my + 4);
      ctx.moveTo(mx + 4, my - 4); ctx.lineTo(mx - 4, my + 4);
      ctx.stroke();
    } else {
      ring(mx, my, 12, '#D9CFB4', 1.6);
      write(String(i + 1), mx, my + 4, { size: 11, weight: 800, colour: '#A2977A', align: 'center' });
    }

    wrap(t.note, w - 58, 12.5, 700).slice(0, 2).forEach((l, li) => {
      write(l, x + 46, y + 22 + li * 16, { size: 12.5, weight: 700, colour: P.ink });
    });
    const tagText = mark === 'good' ? ui.marks.good
      : mark === 'doubt' ? ui.marks.doubt
        : live && state.phase === 'probe' ? meta.probeTag : ui.marks.open;
    write(tagText.toUpperCase(), x + 46, y + D.rowH - 12,
      { size: 8.5, weight: 800, colour: mark === 'good' ? P.mintInk : mark === 'doubt' ? P.redInk : P.faint });
  });
}

function draw(now) {
  const { s, ox, oy } = place();
  tickFace(now);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = P.wall;
  ctx.fillRect(0, 0, cssW, cssH);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  drawChair(now);
  drawPad();
  ctx.restore();
}

function frame(nowMs) {
  pumpWaits(nowMs);
  draw(nowMs);
  requestAnimationFrame(frame);
}

/* ============================================================
   The clock — waits and typing ride the animation loop
   ============================================================ */
const pending = [];
function wait(ms) {
  return new Promise((resolve) => { pending.push({ at: performance.now() + ms, resolve }); });
}
function pumpWaits(nowMs) {
  for (let i = pending.length - 1; i >= 0; i--) {
    if (nowMs >= pending[i].at) pending.splice(i, 1)[0].resolve();
  }
}
function type(ms, run) {
  const total = state.said.length;
  const t0 = performance.now();
  state.typing = true;
  return new Promise((resolve) => {
    const step = () => {
      if (run !== state.run) { state.typing = false; return resolve(); }
      const p = ms > 0 ? clamp((performance.now() - t0) / ms) : 1;
      state.shown = Math.round(total * p);
      if (p < 1) { requestAnimationFrame(step); return; }
      state.shown = total;
      state.typing = false;
      resolve();
    };
    step();
  });
}

async function say(text, run) {
  state.said = text;
  state.shown = 0;
  render();
  await type(timing.typeMs, run);
  if (run === state.run) render();
}

/* ============================================================
   The interview
   ============================================================ */
async function start() {
  const run = state.run;
  state.phase = 'ask';
  state.topic = 0;
  setFace(0.45, 0.2);
  await say(chair.opening, run);
  if (run !== state.run) return;
  await wait(600);
  if (run !== state.run) return;
  await say(current().ask, run);
}

async function answer(optionId) {
  if (state.busy || (state.phase !== 'ask' && state.phase !== 'probe')) return;
  const o = options().find((x) => x.id === optionId);
  if (!o) return;
  const run = state.run;
  state.busy = true;

  /* their pen, their face, their reply */
  state.reaction = o.react;
  state.penAt = performance.now();
  if (o.kind === 'solid') setFace(0.8, 0.15);
  else if (o.kind === 'vague') setFace(0.2, 0.75);
  else setFace(0.15, 0.95);
  await say(o.reply, run);
  if (run !== state.run) return;
  await wait(timing.readMs);
  if (run !== state.run) return;

  const wasProbe = state.phase === 'probe';
  if (o.kind === 'solid') {
    state.marks[state.topic] = 'good';
  } else if (wasProbe) {
    state.marks[state.topic] = 'doubt';      // dodged twice; it is written down
  } else {
    /* they do not move on — the same thing, harder */
    state.probed += 1;
    state.phase = 'probe';
    state.reaction = '';
    state.busy = false;
    setFace(0.2, 0.9);
    await say(current().probe.ask, run);
    return;
  }

  /* on to the next thing they came in to settle */
  state.reaction = '';
  if (state.topic + 1 < topics.length) {
    state.topic += 1;
    state.phase = 'ask';
    state.busy = false;
    setFace(0.45, 0.3);
    await say(current().ask, run);
    return;
  }

  state.phase = 'done';
  state.busy = false;
  setFace(0.5, 0.2);
  render();
}

function finish() {
  const good = state.marks.filter((m) => m === 'good').length;
  const got = good >= rules.verdict.strong ? 'strong' : good >= rules.verdict.some ? 'some' : 'no';

  bridge.complete({
    passed: got === 'strong',
    score: good / topics.length,
    detail: { good, probed: state.probed, marks: [...state.marks] },
  });

  showResult({
    passed: got === 'strong',
    title: got === 'strong' ? result.titleStrong : got === 'some' ? result.titleSome : result.titleNo,
    summary: (got === 'strong' ? result.summaryStrong : got === 'some' ? result.summarySome : result.summaryNo)
      .replace('{n}', String(good)).replace('{p}', String(state.probed)),
    points: [
      ...topics.map((t, i) => result.noteLine
        .replace('{note}', t.note)
        .replace('{state}', state.marks[i] === 'good' ? ui.marks.good.toLowerCase()
          : state.marks[i] === 'doubt' ? ui.marks.doubt.toLowerCase() : 'never settled')),
      state.probed
        ? result.probedLine.replace('{p}', state.probed === 1 ? 'once' : `${state.probed} times`)
        : result.cleanLine,
      result.readable,
      result.lesson,
    ],
    actions: [
      { label: ui.closeCta, kind: 'ghost' },
      { label: ui.againCta, kind: 'primary', onClick: () => restart() },
    ],
  });
}

function restart() {
  document.querySelector('.scrim')?.remove();
  state.run += 1;
  Object.assign(state, {
    phase: 'intro', topic: 0, marks: topics.map(() => 'open'), probed: 0,
    said: '', shown: 0, typing: false, reaction: '', penAt: 0, busy: false,
  });
  setFace(0.4, 0.25);
  render();
  bridge.restart();
}

/* ============================================================
   The panel along the bottom
   ============================================================ */
function render() {
  if (state.phase === 'intro') {
    bottomEl.replaceChildren(el('div.deck', {}, [
      el('div.lead', {}, chair.opening),
      el('div.row', {}, [
        el('div.grow', {}),
        el('button.btn.primary', { type: 'button', onClick: () => start() }, chair.startCta),
      ]),
    ]));
    regionDirty = true;
    return;
  }

  if (state.phase === 'done') {
    bottomEl.replaceChildren(el('div.deck', {}, [
      el('div.lead', {}, ui.settled),
      el('div.row', {}, [
        el('div.grow', {}),
        el('button.btn.primary', { type: 'button', onClick: () => finish() }, ui.endCta),
      ]),
    ]));
    regionDirty = true;
    return;
  }

  bottomEl.replaceChildren(el('div.deck', {}, [
    el(`div.lead${state.phase === 'probe' ? '.warn' : ''}`, {},
      state.phase === 'probe' ? ui.probing : ui.waiting),
    el('div.opts', {}, options().map((o) => el('button.opt', {
      type: 'button',
      disabled: state.busy || state.typing ? true : null,
      onClick: () => answer(o.id),
    }, [el('span.txt', {}, o.label)]))),
  ]));
  regionDirty = true;
}

/* ============================================================
   Start
   ============================================================ */
document.getElementById('eyebrow').textContent = meta.eyebrow;
document.getElementById('title').textContent = meta.title;
document.getElementById('restart').addEventListener('click', () => { restart(); });

resizeCanvas();
requestAnimationFrame(frame);
render();

window.__rival = { state, face, start, answer, finish, restart };

requestAnimationFrame(() => { hideLoading(); bridge.ready(); });
