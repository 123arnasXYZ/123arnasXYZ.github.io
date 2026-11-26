/* ============================================================
   15 — Give learners a role

   One call, taken from inside one seat. The role is stated once,
   on a card, and then never explained again: a list of what only
   you can do and a list of what you may not. After that there is
   a caller, a line that stays open, and three options at a time.

   Two things carry the idea. Half the wrong answers are wrong
   only because of who is saying them — telling somebody it is
   probably indigestion is a perfectly kind sentence that a call
   handler is not allowed to say. And the clock never waits: it
   runs while you decide, every choice costs time, and the ending
   is built around how long it took to get an ambulance moving.

   No Three.js and no WebGL: one <canvas>, one 2D context, drawn
   in the fixed design space given by view.board and scaled as a
   single piece into whatever room the overlay leaves it. Every
   wait rides the animation loop, so a throttled tab cannot leave
   the caller mid-sentence.
   ============================================================ */

import { el, showResult, hideLoading } from '../../shared/ui.js';
import { createBridge } from '../../shared/embed.js';
import {
  meta, role, call, beats, rules, ui, result,
  palette as P, view, timing,
} from './content.js';

const bridge = createBridge('give-a-role');
const TAU = Math.PI * 2;

/* Hoisted on purpose: used while the module is still starting up. */
function font(weight, size, style = '') {
  return `${style} ${weight} ${size}px ${view.fontFamily}`.trim();
}
function clamp(v, lo = 0, hi = 1) { return Math.max(lo, Math.min(hi, v)); }
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
function lerp(a, b, t) { return a + (b - a) * t; }
function mmss(s) {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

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

   `clock` is the call in seconds. It runs on its own while a
   decision is open and jumps by whatever the choice cost.
   ============================================================ */
const state = {
  phase: 'brief',        // brief | call | after | done
  beat: 0,
  clock: 0,
  clockFrom: 0,          // performance.now() when the current decision opened
  deadline: 0,           // when the silence answers for you
  dispatchedAt: null,
  flagged: false,
  outside: 0,
  log: [],               // what went on the record, for the ending
  /* The call as it reads back: her lines, what you did, and what it
     led to, in the order they happened. Nothing is ever removed —
     the panel scrolls itself instead. */
  thread: [],            // { who: 'them' | 'you' | 'note', text }
  shown: 0,              // characters typed of the last line, while it arrives
  typing: false,
  result: '',            // the consequence of the last choice
  picks: [],
  run: 0,
};

const face = { worry: 0.55 };
let faceFrom = 0.55;
let faceTo = 0.55;
let faceAt = 0;

function setWorry(v) {
  faceFrom = face.worry;
  faceTo = clamp(v, 0, 1);
  faceAt = performance.now();
}
function tickFace(now) {
  const p = faceAt ? easeOut(clamp((now - faceAt) / timing.faceMs)) : 1;
  face.worry = lerp(faceFrom, faceTo, p);
}

/** The call clock, including the part of this decision already spent. */
function clockNow() {
  if (state.phase !== 'call' || !state.clockFrom) return state.clock;
  return state.clock + ((performance.now() - state.clockFrom) / 1000) * rules.clockRate;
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
function ring(x, y, r, from, to, colour, width) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.1, r), from, to);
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

/* ============================================================
   The caller

   One face, one number: `worry`. Nothing on this canvas knows
   what was chosen.
   ============================================================ */
let blinkAt = 0;

function drawCaller(now) {
  const C = view.caller;
  fillRounded(C.x, C.y, C.w, view.board.h - C.y * 2, 16, P.paper);
  strokeRounded(C.x, C.y, C.w, view.board.h - C.y * 2, 16, P.line, 1.5);

  const w = face.worry;
  const sway = Math.sin(now / 900) * (1 + w * 2.2);

  /* shoulders */
  ctx.save();
  ctx.translate(C.cx + sway * 0.4, C.cy + 108);
  fillRounded(-16, -42, 32, 50, 11, P.skinShade);
  ctx.beginPath();
  ctx.roundRect(-72, -4, 144, 112, [56, 56, 14, 14]);
  ctx.fillStyle = P.coat;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-30, -2);
  ctx.lineTo(0, 34);
  ctx.lineTo(30, -2);
  ctx.quadraticCurveTo(0, 12, -30, -2);
  ctx.fillStyle = P.coatDark;
  ctx.fill();
  ctx.restore();

  /* head */
  ctx.save();
  ctx.translate(C.cx + sway, C.cy);
  ctx.rotate(sway * 0.004);
  oval(0, -2, C.r + 9, C.r + 12, P.hair);
  oval(-C.r + 2, 16, 13, 36, P.hair);
  oval(C.r - 2, 16, 13, 36, P.hair);
  oval(-C.r + 6, 6, 8, 12, P.skinShade);
  oval(C.r - 6, 6, 8, 12, P.skinShade);
  oval(0, 2, C.r - 6, C.r + 2, P.skin);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, -C.r + 20, C.r - 4, 30, 0, Math.PI, TAU);
  ctx.fillStyle = P.hair;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-C.r + 8, -C.r + 22);
  ctx.quadraticCurveTo(-6, -C.r + 42, C.r - 10, -C.r + 16);
  ctx.quadraticCurveTo(0, -C.r + 8, -C.r + 8, -C.r + 22);
  ctx.fillStyle = P.hairLight;
  ctx.fill();
  ctx.restore();

  /* eyes — wider the more worried she is */
  const blinking = (now - blinkAt) % timing.blinkEveryMs < timing.blinkMs;
  const open = blinking ? 0.08 : 0.9 + w * 0.35;
  for (const sx of [-1, 1]) {
    const ex = sx * 21;
    oval(ex, -4, 10.5, 8.5 * open, '#FFFFFF');
    disc(ex + sx * 1.2, -4 + w * 1.4, 4.8, P.eye);
    if (open > 0.3) disc(ex + sx * 1.2 + 1.5, -5.6, 1.5, '#FFFFFF');
    ctx.beginPath();
    ctx.ellipse(ex, -4 - 8.5 * open, 10.5, 6, 0, 0, Math.PI, true);
    ctx.fillStyle = P.skin;
    ctx.fill();
  }

  /* brows climb with the worry */
  for (const sx of [-1, 1]) {
    const bx = sx * 21;
    const inner = -20 - w * 7;
    ctx.beginPath();
    ctx.moveTo(bx - sx * 12, -20 + w * 2);
    ctx.quadraticCurveTo(bx, inner - 4, bx + sx * 11, inner);
    ctx.strokeStyle = P.hair;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.lineCap = 'butt';

  /* mouth */
  const curve = -3 - w * 9;
  ctx.beginPath();
  ctx.moveTo(-15, 27 - curve * 0.25);
  ctx.quadraticCurveTo(0, 27 + curve, 15, 27 - curve * 0.25);
  ctx.strokeStyle = P.mouth;
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.restore();

  /* who she is */
  write(call.caller, C.cx, C.cy + 232, { size: 16, weight: 800, colour: P.ink, align: 'center' });
  wrap(call.about, C.w - 56, 12, 600).forEach((l, i) => {
    write(l, C.cx, C.cy + 251 + i * 16, { size: 12, weight: 600, colour: P.faint, align: 'center' });
  });

  /* the line, and the bars that say it is still open */
  const by = view.board.h - 70;
  fillRounded(C.x + 22, by, C.w - 44, 46, 12, P.deskDark);
  disc(C.x + 44, by + 23, 5, state.phase === 'call' ? P.mint : P.deskFaint);
  write(ui.lineOpen, C.x + 58, by + 20, { size: 9.5, weight: 800, colour: P.deskFaint });
  write(mmss(clockNow()), C.x + 58, by + 37, { size: 15, weight: 800, colour: '#fff' });
  if (state.phase === 'call') {
    for (let i = 0; i < 9; i++) {
      const h = 4 + Math.abs(Math.sin(now / 220 + i * 0.7)) * (state.typing ? 15 : 5);
      fillRounded(C.x + C.w - 110 + i * 9, by + 23 - h / 2, 4, h, 2, P.wave);
    }
  }
}

/* ============================================================
   The record, down the right
   ============================================================ */
/** What an entry will take up, worked out before anything is drawn so
    the thread can be laid out from the bottom of the panel upwards. */
function layout(entry, maxW) {
  if (entry.who === 'note') {
    const lines = wrap(entry.text, maxW - 34, 13, 600);
    return { kind: 'note', lines, h: lines.length * 18 + 14 };
  }
  const mine = entry.who === 'you';
  const pad = 13;
  const size = mine ? 13 : 14.5;
  const lh = mine ? 18 : 20;
  const lines = wrap(entry.text || ' ', maxW - pad * 2, size, mine ? 700 : 600);
  let w = pad * 2;
  ctx.font = font(mine ? 700 : 600, size);
  for (const l of lines) w = Math.max(w, ctx.measureText(l).width + pad * 2);
  w = Math.min(Math.max(w, 150), maxW);
  return { kind: 'bubble', mine, lines, pad, size, lh, w, h: pad * 2 + lines.length * lh + 15 };
}

function drawEntry(x, y, maxW, lay, label) {
  if (lay.kind === 'note') {
    fillRounded(x, y, maxW, lay.h, 11, '#fff');
    fillRounded(x, y, 3.5, lay.h, 2, P.blue);
    lay.lines.forEach((l, i) => {
      write(l, x + 17, y + 22 + i * 18, { size: 13, weight: 600, colour: P.dim });
    });
    return;
  }
  const bx = lay.mine ? x + maxW - lay.w : x;
  fillRounded(bx, y, lay.w, lay.h, 13, lay.mine ? P.bubbleYou : P.bubbleThem);
  if (!lay.mine) strokeRounded(bx, y, lay.w, lay.h, 13, P.line, 1.5);
  write(label.toUpperCase(), bx + lay.pad, y + lay.pad + 11,
    { size: 9, weight: 800, colour: lay.mine ? 'rgba(255,255,255,0.72)' : P.faint });
  lay.lines.forEach((l, i) => {
    write(l, bx + lay.pad, y + lay.pad + 28 + i * lay.lh,
      { size: lay.size, weight: lay.mine ? 700 : 600, colour: lay.mine ? '#fff' : P.ink });
  });
}

function drawChat(now) {
  const C = view.chat;
  const h = view.board.h - C.y * 2;
  fillRounded(C.x, C.y, C.w, h, 16, P.soft);
  strokeRounded(C.x, C.y, C.w, h, 16, P.line, 1.5);

  /* the clock, with the ring that is this decision's share of it */
  const cx = C.x + C.w - 56;
  const cy = C.y + 52;
  const open = state.phase === 'call' && state.deadline;
  const left = open ? clamp((state.deadline - now) / rules.decideMs) : 0;
  ring(cx, cy, 30, 0, TAU, P.line, 5);
  if (open) {
    const warn = left < 0.3;
    ring(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + TAU * left, warn ? P.clockWarn : P.blue, 5);
    write(String(Math.ceil((state.deadline - now) / 1000)), cx, cy + 3,
      { size: 20, weight: 800, colour: warn ? P.redInk : P.ink, align: 'center' });
    write(ui.secLabel, cx, cy + 16, { size: 7.5, weight: 800, colour: P.faint, align: 'center' });
  } else {
    write(mmss(clockNow()), cx, cy + 5, { size: 14.5, weight: 800, colour: P.ink, align: 'center' });
  }
  write(ui.lineOpen, C.x + C.pad, C.y + 30, { size: 9.5, weight: 800, colour: P.faint });
  write(`${state.beat + (state.phase === 'done' ? 0 : 1)} / ${beats.length}`,
    C.x + C.pad, C.y + 50, { size: 15, weight: 800, colour: P.ink });

  /* The whole call, oldest at the top. When it outgrows the panel the
     earliest entries scroll off, which is what a transcript does. */
  const x = C.x + C.pad;
  const maxW = C.w - C.pad * 2;
  const top = C.y + 92;
  const bottom = view.board.h - C.y - 16;

  const last = state.thread.length - 1;
  const entries = state.thread.map((e, i) => (
    i === last && e.who === 'them' && state.typing
      ? { ...e, text: e.text.slice(0, state.shown) || ' ' }
      : e
  ));
  const lays = entries.map((e) => layout(e, maxW));

  /* take as many of the most recent as will fit */
  let used = 0;
  let first = 0;
  for (let i = lays.length - 1; i >= 0; i--) {
    const add = lays[i].h + (i === lays.length - 1 ? 0 : C.gap);
    if (used + add > bottom - top) { first = i + 1; break; }
    used += add;
  }

  ctx.save();
  rounded(C.x + 4, top - 6, C.w - 8, bottom - top + 12, 12);
  ctx.clip();
  let y = bottom - used;
  for (let i = first; i < lays.length; i++) {
    drawEntry(x, y, maxW, lays[i], entries[i].who === 'you' ? ui.youLabel : ui.callerLabel);
    y += lays[i].h + C.gap;
  }
  ctx.restore();

  /* a hint that there is more above, rather than a hard cut */
  if (first > 0) {
    const g = ctx.createLinearGradient(0, top - 6, 0, top + 26);
    g.addColorStop(0, P.soft);
    g.addColorStop(1, 'rgba(244,246,250,0)');
    ctx.fillStyle = g;
    ctx.fillRect(C.x + 4, top - 6, C.w - 8, 32);
  }
}

/* ============================================================
   The briefing screen — the role, once
   ============================================================ */
function drawBrief() {
  const w = view.board.w;
  write(role.name, w / 2, 86, { size: 30, weight: 800, colour: P.ink, align: 'center' });
  write(role.line, w / 2, 112, { size: 14, weight: 700, colour: P.faint, align: 'center' });

  const B = view.brief;
  const total = B.cardW * 2 + B.gap;
  const x0 = (w - total) / 2;
  const y = 152;
  const h = 236;

  const cards = [
    { title: role.canLabel, items: role.can, tint: P.mintTint, ink: P.mintInk, x: x0 },
    { title: role.cannotLabel, items: role.cannot, tint: P.redTint, ink: P.redInk, x: x0 + B.cardW + B.gap },
  ];

  for (const c of cards) {
    fillRounded(c.x, y, B.cardW, h, 18, c.tint);
    write(c.title.toUpperCase(), c.x + 26, y + 34, { size: 11, weight: 800, colour: c.ink });
    let iy = y + 66;
    for (const item of c.items) {
      const lines = wrap(item, B.cardW - 70, 14.5, 700);
      disc(c.x + 31, iy - 5, 4, c.ink);
      lines.forEach((l, i) => {
        write(l, c.x + 46, iy + i * 19, { size: 14.5, weight: 700, colour: P.ink });
      });
      iy += lines.length * 19 + 12;
    }
  }

  write(meta.disclaimer, w / 2, view.board.h - 24,
    { size: 11.5, weight: 600, colour: P.faint, align: 'center' });
}

/* ============================================================
   Drawing
   ============================================================ */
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
  if (state.phase === 'brief') drawBrief();
  else { drawCaller(now); drawChat(now); }
  ctx.restore();

  /* the silence answers for you */
  if (state.phase === 'call' && state.deadline && now >= state.deadline) {
    const b = beats[state.beat];
    state.deadline = 0;
    resolve(b, null);
  }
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
  const total = (state.thread[state.thread.length - 1]?.text ?? '').length;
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

/* ============================================================
   Taking the call
   ============================================================ */
async function start() {
  const run = state.run;
  state.phase = 'call';
  state.thread = [{ who: 'them', text: call.opening }];
  state.shown = 0;
  setWorry(0.6);
  render();
  await type(timing.typeMs, run);
  if (run !== state.run) return;
  await wait(500);
  if (run !== state.run) return;
  openBeat(0);
}

async function openBeat(i) {
  const run = state.run;
  state.beat = i;
  state.result = '';
  const b = beats[i];
  state.thread.push({ who: 'them', text: b.says });
  state.shown = 0;
  render();
  await type(timing.typeMs, run);
  if (run !== state.run) return;

  /* only now does the clock on this decision start */
  state.clockFrom = performance.now();
  state.deadline = performance.now() + rules.decideMs;
  render();
}

/** One choice, or `null` when the silence made it. */
async function resolve(beat, option) {
  const run = state.run;
  const taken = option ?? beat.silence;

  /* bank the thinking time, then the cost of the choice itself */
  state.clock = clockNow() + taken.seconds;
  state.clockFrom = 0;
  state.deadline = 0;

  if (option) {
    state.picks.push({ beat: beat.id, option: option.id, kind: option.kind });
    if (option.kind === 'outside') state.outside += 1;
    if (option.dispatch && state.dispatchedAt === null) state.dispatchedAt = state.clock;
    if (option.flag) state.flagged = true;
  } else {
    state.picks.push({ beat: beat.id, option: null, kind: 'silence' });
  }

  state.log.push(taken.log);
  state.thread.push({ who: 'you', text: taken.log });
  state.thread.push({ who: 'note', text: taken.result });
  state.result = taken.result;
  setWorry(option && option.kind === 'yours' ? 0.42 : 0.85);
  render();

  await wait(timing.resultMs);
  if (run !== state.run) return;

  if (state.beat + 1 < beats.length) { openBeat(state.beat + 1); return; }
  finish();
}

function choose(optionId) {
  if (state.phase !== 'call' || !state.deadline) return;
  const b = beats[state.beat];
  const o = b.options.find((x) => x.id === optionId);
  if (!o) return;
  resolve(b, o);
}

function finish() {
  state.phase = 'done';
  const t = state.dispatchedAt;
  const fast = t !== null && t <= rules.goodDispatch;
  const ok = t !== null && t <= rules.okDispatch;

  bridge.complete({
    passed: ok && state.flagged,
    score: t === null ? 0 : clamp(rules.goodDispatch / t, 0.1, 1),
    detail: { dispatchedAt: t, flagged: state.flagged, outside: state.outside, picks: state.picks },
  });

  showResult({
    passed: fast && state.flagged,
    title: t === null ? result.titleNone
      : (fast ? result.titleFast : result.titleSlow).replace('{t}', mmss(t)),
    summary: t === null ? result.summaryNone : fast ? result.summaryFast : result.summarySlow,
    points: [
      ...state.log.map((entry, i) => `<b>${i + 1}.</b> ${entry}`),
      state.flagged ? result.flagged : result.notFlagged,
      state.outside ? result.outside.replace('{n}', String(state.outside)) : result.clean,
      result.lesson,
      `<i>${result.note}</i>`,
    ],
    actions: [
      { label: ui.closeCta, kind: 'ghost' },
      { label: ui.againCta, kind: 'primary', onClick: () => restart() },
    ],
  });
  render();
}

function restart() {
  document.querySelector('.scrim')?.remove();
  state.run += 1;
  Object.assign(state, {
    phase: 'brief', beat: 0, clock: 0, clockFrom: 0, deadline: 0,
    dispatchedAt: null, flagged: false, outside: 0,
    log: [], thread: [], shown: 0, typing: false, result: '', picks: [],
  });
  setWorry(0.55);
  render();
  bridge.restart();
}

/* ============================================================
   The panel along the bottom — the briefing, then three options
   ============================================================ */
function render() {
  if (state.phase === 'brief') {
    bottomEl.replaceChildren(el('div.brief', {}, [
      el('div.foot', {}, [
        el('div.note', {}, role.note),
        el('button.btn.primary', { type: 'button', onClick: () => start() }, role.startCta),
      ]),
    ]));
    regionDirty = true;
    return;
  }

  if (state.phase === 'done') {
    bottomEl.replaceChildren(el('div.deck', {}, [
      el('div.lead', {}, ui.endCta),
      el('div.said', {}, state.dispatchedAt === null
        ? ui.notDispatched
        : ui.dispatchedAt.replace('{t}', mmss(state.dispatchedAt))),
    ]));
    regionDirty = true;
    return;
  }

  const open = Boolean(state.deadline);
  const b = beats[state.beat];

  bottomEl.replaceChildren(el('div.deck', {}, [
    state.result
      ? el('div.said', {}, state.result)
      : el(`div.lead${open ? '' : ''}`, {}, open ? ui.deciding : ui.silenceWarn),
    el('div.opts', {}, b.options.map((o) => el(`button.opt.${o.kind}`, {
      type: 'button',
      disabled: open ? null : true,
      onClick: () => choose(o.id),
    }, [
      el('span.tag', {}, ui.tags[o.kind]),
      el('span.txt', {}, o.label),
      el('span.cost', {}, ui.cost(o.seconds)),
    ]))),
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

window.__role = { state, start, choose, restart, clockNow };

requestAnimationFrame(() => { hideLoading(); bridge.ready(); });
