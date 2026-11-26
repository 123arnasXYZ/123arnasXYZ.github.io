/* ============================================================
   08 — Make progress impossible to miss

   Four circles and a bar. The first is open, the rest are locked;
   finishing one opens the next and moves the bar. There is no
   scenario and no content, because the idea does not need any:
   the whole thing is whether you can see where you are without
   being told.

   Three states, and every one of them is doing a job. Done is a
   tick. Open is the only thing that moves, so nobody has to be
   told where to click. Locked is drawn rather than hidden, which
   is what turns four screens into a route.

   No Three.js and no WebGL: one <canvas>, one 2D context, drawn
   in the fixed design space given by view.board and scaled as a
   single piece into whatever room the overlay leaves it.
   ============================================================ */

import { el, toast, showResult, hideLoading } from '../../shared/ui.js';
import { createBridge } from '../../shared/embed.js';
import { meta, steps, result, palette as P, view, timing } from './content.js';

const bridge = createBridge('progress-map');
const TAU = Math.PI * 2;

/* Hoisted on purpose: used while the module is still starting up. */
function font(weight, size, style = '') {
  return `${style} ${weight} ${size}px ${view.fontFamily}`.trim();
}
function clamp(v, lo = 0, hi = 1) { return Math.max(lo, Math.min(hi, v)); }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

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

   `done` is how many steps are finished. Everything on screen is
   read off that one number.
   ============================================================ */
const state = {
  done: 0,
  shown: 0,        // the bar, catching up to `done`
  barFrom: 0,
  barAt: 0,
  popAt: 0,        // the step that just landed
  popIndex: -1,
  run: 0,
};

function isDone(i) { return i < state.done; }
function isOpen(i) { return i === state.done; }

/* ============================================================
   Where the circles are
   ============================================================ */
function centreOf(i) {
  const R = view.row;
  const gap = steps.length > 1 ? (R.to - R.from) / (steps.length - 1) : 0;
  return { x: R.from + i * gap, y: R.y };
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
function write(str, x, y, { size = 13, weight = 700, colour = P.ink, align = 'left' } = {}) {
  ctx.font = font(weight, size);
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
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
/** A padlock, drawn rather than hidden — locked is information too. */
function padlock(cx, cy, size, colour) {
  const w = size;
  const h = size * 0.78;
  fillRounded(cx - w / 2, cy - h / 2 + size * 0.1, w, h, size * 0.2, colour);
  ctx.beginPath();
  ctx.arc(cx, cy - h / 2 + size * 0.1, w * 0.32, Math.PI, TAU);
  ctx.strokeStyle = colour;
  ctx.lineWidth = size * 0.16;
  ctx.stroke();
}

/* ============================================================
   Drawing
   ============================================================ */
function drawBar(now) {
  const B = view.bar;
  const total = steps.length;

  /* the number catching up to the truth */
  const p = state.barAt ? easeOut(clamp((now - state.barAt) / timing.bar)) : 1;
  state.shown = state.barFrom + (state.done - state.barFrom) * p;

  write(meta.barLabel.toUpperCase(), B.x, B.y - 16, { size: 10.5, weight: 800, colour: P.faint });
  write(meta.countLabel.replace('{done}', String(state.done)).replace('{total}', String(total)),
    B.x + B.w, B.y - 16, { size: 12.5, weight: 800, colour: P.blue, align: 'right' });

  fillRounded(B.x, B.y, B.w, B.h, B.h / 2, P.track);
  const w = B.w * clamp(state.shown / total);
  if (w > 2) fillRounded(B.x, B.y, w, B.h, B.h / 2, state.done === total ? P.mintInk : P.blue);

  /* a notch per step, so the bar is countable as well as fillable */
  for (let i = 1; i < total; i++) {
    const x = B.x + (B.w / total) * i;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 1, B.y, 2, B.h);
  }
}

function drawSteps(now) {
  const R = view.row;

  /* the line between them, filled as far as you have got */
  const a = centreOf(0);
  const b = centreOf(steps.length - 1);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = P.track;
  ctx.lineWidth = 8;
  ctx.stroke();
  const reach = clamp(state.shown / Math.max(1, steps.length - 1));
  if (reach > 0) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x + (b.x - a.x) * reach, a.y);
    ctx.strokeStyle = P.blue;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  ctx.lineCap = 'butt';

  steps.forEach((s, i) => {
    const c = centreOf(i);
    const done = isDone(i);
    const open = isOpen(i);
    const pop = state.popIndex === i && state.popAt
      ? clamp((now - state.popAt) / timing.pop) : 1;
    const r = R.r * (pop < 1 ? 1 + 0.12 * Math.sin(pop * Math.PI) : 1);

    if (done) {
      disc(c.x, c.y, r, P.mintInk);
      tick(c.x, c.y, r * 0.42, '#fff', 5);
    } else if (open) {
      /* the only thing on screen that moves */
      const beat = (now % timing.pulse) / timing.pulse;
      ctx.save();
      ctx.globalAlpha = 0.45 * (1 - beat);
      ring(c.x, c.y, r + 6 + beat * 18, P.blue, 3);
      ctx.restore();
      disc(c.x, c.y, r, P.blue);
      write(s.label, c.x, c.y + 13, { size: 34, weight: 800, colour: '#fff', align: 'center' });
    } else {
      disc(c.x, c.y, r, P.locked);
      ring(c.x, c.y, r, P.lockedEdge, 2);
      write(s.label, c.x, c.y + 11, { size: 28, weight: 800, colour: P.lockedInk, align: 'center' });
      padlock(c.x, c.y + r + 22, 17, P.lockedInk);
    }
  });
}

function draw(now) {
  const { s, ox, oy } = place();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = P.wall;
  ctx.fillRect(0, 0, cssW, cssH);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  drawBar(now);
  drawSteps(now);
  ctx.restore();
}

function frame(nowMs) {
  pumpWaits(nowMs);
  draw(nowMs);
  requestAnimationFrame(frame);
}

/* ============================================================
   The clock — waits ride the animation loop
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

/* ============================================================
   Clicking
   ============================================================ */
function boardPoint(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left - placed.ox) / placed.s,
    y: (ev.clientY - r.top - placed.oy) / placed.s,
  };
}
function stepAt(pt) {
  for (let i = 0; i < steps.length; i++) {
    const c = centreOf(i);
    if (Math.hypot(pt.x - c.x, pt.y - c.y) <= view.row.r + 4) return i;
  }
  return -1;
}

canvas.addEventListener('pointerdown', (ev) => {
  const i = stepAt(boardPoint(ev));
  if (i < 0) return;
  if (isOpen(i)) { complete(i); return; }
  if (!isDone(i)) {
    toast(meta.lockedToast.replace('{n}', steps[i].label).replace('{m}', steps[state.done].label), 'warn');
  }
});
canvas.addEventListener('pointermove', (ev) => {
  const i = stepAt(boardPoint(ev));
  canvas.style.cursor = i >= 0 && !isDone(i) ? 'pointer' : 'default';
});

async function complete(i) {
  const run = state.run;
  state.barFrom = state.shown;
  state.done = i + 1;
  state.barAt = performance.now();
  state.popIndex = i;
  state.popAt = performance.now();
  bridge.progress(state.done / steps.length, { done: state.done });
  render();

  if (state.done < steps.length) return;

  await wait(timing.bar + 260);
  if (run !== state.run) return;
  finish();
}

function finish() {
  bridge.complete({ passed: true, score: 1, detail: { done: state.done } });
  showResult({
    passed: true,
    title: result.title,
    summary: result.summary,
    points: result.points,
    actions: [
      { label: result.close, kind: 'ghost' },
      { label: result.again, kind: 'primary', onClick: () => restart() },
    ],
  });
}

function restart() {
  document.querySelector('.scrim')?.remove();
  state.run += 1;
  state.done = 0;
  state.shown = 0;
  state.barFrom = 0;
  state.barAt = performance.now();
  state.popIndex = -1;
  state.popAt = 0;
  render();
  bridge.restart();
}

/* ============================================================
   The line along the bottom
   ============================================================ */
function render() {
  const all = state.done >= steps.length;
  bottomEl.replaceChildren(el('div.bar', {}, [
    el('div.say', {}, all
      ? meta.donePrompt
      : meta.nextPrompt.replace('{n}', steps[state.done].label)),
    el('div.acts', {}, all
      ? el('button.btn.primary', { type: 'button', onClick: () => restart() }, meta.restartCta)
      : null),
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

window.__progress = { state, complete, restart };

requestAnimationFrame(() => { hideLoading(); bridge.ready(); });
