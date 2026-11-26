/* ============================================================
   16 — Give learners a taste of mastery

   Two collapses. The first one you only watch: somebody who has
   done it a hundred times works through a cardiac arrest in a
   supermarket aisle at the speed it really happens, every move
   named as it is made. Nothing is asked of the learner at all.
   That is the taste — competence looks ordered rather than
   clever, and you have now seen the order.

   Then the same five moves in a different room, with the support
   taken away. The first four are the ones you watched. The fifth
   cannot be, because this casualty is breathing, and copying what
   you saw is the wrong answer. The ending is built on that
   difference.

   No Three.js and no WebGL: one <canvas>, one 2D context. Both
   collapses are drawn by the same scene function, which knows
   nothing about which beat it is in — it only reads a handful of
   flags that content.js sets.
   ============================================================ */

import { el, showResult, hideLoading } from '../../shared/ui.js';
import { createBridge } from '../../shared/embed.js';
import {
  meta, watch, trial, rules, ui, result,
  palette as P, view, timing,
} from './content.js';

const bridge = createBridge('taste-of-mastery');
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

   `scene` is the only thing the drawing reads. Both beats write
   into it from content.js, which is why one scene function can
   draw a supermarket aisle and a meeting room.
   ============================================================ */
const state = {
  phase: 'intro',       // intro | watch | handover | trial | done
  step: 0,
  picks: [],
  result: '',
  run: 0,
};

const scene = {
  responder: 'standing', // standing | head | chest | away
  hazard: null,          // null | 'seen'
  response: false,
  bystanderGone: false,
  phone: false,
  airway: false,
  listening: false,
  compressions: false,
  recovery: false,
  defib: null,
};

function setScene(spec = {}) {
  Object.assign(scene, {
    responder: 'standing', hazard: null, response: false, bystanderGone: scene.bystanderGone,
    phone: scene.phone, airway: false, listening: false, compressions: false,
    recovery: scene.recovery, defib: scene.defib,
  }, spec);
}
function clearScene() {
  Object.assign(scene, {
    responder: 'standing', hazard: null, response: false, bystanderGone: false,
    phone: false, airway: false, listening: false, compressions: false,
    recovery: false, defib: null,
  });
}

/* The first two screens are the first aider's collapse; the rest is yours. */
function watching() { return state.phase === 'intro' || state.phase === 'watch' || state.phase === 'handover'; }
function setting() { return watching() ? watch.setting : trial.setting; }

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
   The scene

   One floor, one casualty, one responder, one bystander. Every
   difference between the two collapses is a flag.
   ============================================================ */
const S = view.scene;
const FLOOR = S.floorY;
const BODY = { x: S.x + 180, y: FLOOR - 18 };   // the casualty's chest

function person(x, y, h, colour, dark, pose = 'standing') {
  /* A standing figure: head, body, legs. Nothing clever. */
  const headR = h * 0.17;
  if (pose === 'kneel') {
    disc(x, y - h * 0.62, headR, P.skin);
    fillRounded(x - h * 0.17, y - h * 0.52, h * 0.34, h * 0.42, h * 0.1, colour);
    fillRounded(x - h * 0.22, y - h * 0.12, h * 0.46, h * 0.14, h * 0.06, dark);
    return;
  }
  disc(x, y - h * 0.84, headR, P.skin);
  fillRounded(x - h * 0.16, y - h * 0.72, h * 0.32, h * 0.46, h * 0.1, colour);
  fillRounded(x - h * 0.14, y - h * 0.28, h * 0.11, h * 0.28, h * 0.05, dark);
  fillRounded(x + h * 0.03, y - h * 0.28, h * 0.11, h * 0.28, h * 0.05, dark);
}

function drawCasualty(now) {
  const x = BODY.x;
  const y = FLOOR;

  if (scene.recovery) {
    /* on her side: knee up, head tilted back, one arm under the cheek */
    fillRounded(x - 70, y - 30, 150, 30, 15, P.casualty);
    fillRounded(x + 50, y - 54, 34, 30, 12, P.casualtyDark);
    disc(x - 86, y - 24, 19, P.skin);
    fillRounded(x - 104, y - 10, 36, 10, 5, P.skin);
    return;
  }

  /* on her back: head left, feet right */
  fillRounded(x - 66, y - 26, 150, 26, 13, P.casualty);
  fillRounded(x + 78, y - 22, 54, 20, 10, P.casualtyDark);
  fillRounded(x - 60, y - 38, 54, 14, 7, P.skin);         // an arm out
  const tilt = scene.airway ? -0.22 : 0;
  ctx.save();
  ctx.translate(x - 86, y - 20);
  ctx.rotate(tilt);
  disc(0, 0, 20, P.skin);
  disc(6, -4, 2.2, P.ink);
  ctx.restore();

  /* the ten seconds: breath coming back, or not */
  if (scene.listening) {
    const p = (now % 2600) / 2600;
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(p * TAU);
    ring(x + 4, y - 30, 26 + p * 18, P.focusEdge, 2);
    ctx.restore();
  }
  if (scene.compressions) {
    const p = (now % rules.compressionMs) / rules.compressionMs;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ring(x + 4, y - 30, 16 + p * 26, P.redInk, 3);
    ctx.restore();
  }
}

function drawScene(now) {
  const h = view.board.h - S.y * 2;
  fillRounded(S.x, S.y, S.w, h, 16, P.room);

  /* back wall, floor, and the defib cabinet on it */
  fillRounded(S.x, FLOOR, S.w, h - FLOOR + S.y, 0, P.floor);
  ctx.fillStyle = P.floorLine;
  ctx.fillRect(S.x, FLOOR, S.w, 2);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = P.floorLine;
    ctx.fillRect(S.x + 40 + i * 96, FLOOR + 10, 2, h - FLOOR + S.y - 10);
  }
  fillRounded(S.x + S.w - 96, 84, 56, 70, 8, P.defib);
  write('AED', S.x + S.w - 68, 124, { size: 13, weight: 800, colour: '#fff', align: 'center' });

  /* where you are */
  write(meta.settingLabel.toUpperCase(), S.x + 24, S.y + 28, { size: 9.5, weight: 800, colour: P.faint });
  write(setting(), S.x + 24, S.y + 48, { size: 15, weight: 800, colour: P.ink });

  /* the hazard, when somebody has actually looked for it */
  if (scene.hazard) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    fillRounded(BODY.x + 150, FLOOR - 16, 86, 16, 8, P.hazardTint);
    ring(BODY.x + 193, FLOOR - 8, 30, P.hazard, 2.5);
    write('!', BODY.x + 193, FLOOR - 2, { size: 16, weight: 800, colour: P.hazard, align: 'center' });
    ctx.restore();
  }

  drawCasualty(now);

  /* the responder, where this move puts them */
  if (scene.responder === 'head') {
    person(BODY.x - 120, FLOOR, 150, P.responder, P.responderDark, 'kneel');
  } else if (scene.responder === 'chest') {
    const p = scene.compressions ? Math.abs(Math.sin((now % rules.compressionMs) / rules.compressionMs * Math.PI)) : 0;
    ctx.save();
    ctx.translate(0, p * 5);
    person(BODY.x - 30, FLOOR, 150, P.responder, P.responderDark, 'kneel');
    ctx.restore();
  } else if (scene.responder === 'away') {
    ctx.save();
    ctx.globalAlpha = 0.35;
    person(S.x + S.w - 150, FLOOR, 150, P.responder, P.responderDark);
    ctx.restore();
  } else {
    person(BODY.x - 150, FLOOR, 150, P.responder, P.responderDark);
  }

  /* shouting at them is a thing you can see */
  if (scene.response) {
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(now / 160);
    ring(BODY.x - 86, FLOOR - 20, 34, P.focusEdge, 2.5);
    ctx.restore();
  }

  /* the bystander: here until they are sent, then gone */
  if (!scene.bystanderGone) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    person(S.x + S.w - 210, FLOOR, 136, P.bystander, '#6B7689');
    ctx.restore();
  }

  /* 999 on speaker, beside the casualty */
  if (scene.phone) {
    fillRounded(BODY.x + 34, FLOOR - 12, 20, 34, 5, P.phone);
    disc(BODY.x + 44, FLOOR + 1, 4, P.phoneOn);
    ctx.save();
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 420);
    ring(BODY.x + 44, FLOOR + 1, 14 + Math.sin(now / 420) * 3, P.phoneOn, 1.6);
    ctx.restore();
  }

  /* the badge that says whose hands these are */
  const badge = state.phase === 'watch' ? meta.watchBadge : meta.doBadge;
  const bw = ctx.measureText(badge).width;
  if (state.phase === 'watch' || state.phase === 'trial') {
    ctx.font = font(800, 10.5);
    const w = ctx.measureText(badge).width + 26;
    fillRounded(S.x + S.w - w - 20, S.y + 20, w, 24, 12,
      state.phase === 'watch' ? P.focus : P.mintTint);
    write(badge.toUpperCase(), S.x + S.w - w - 7, S.y + 36,
      { size: 10.5, weight: 800, colour: state.phase === 'watch' ? P.focusEdge : P.mintInk });
  }
  void bw;
}

/* ============================================================
   The five moves, down the right
   ============================================================ */
function drawSide() {
  const K = view.side;
  const h = view.board.h - K.y * 2;
  fillRounded(K.x, K.y, K.w, h, 16, P.paper);
  strokeRounded(K.x, K.y, K.w, h, 16, P.line, 1.5);

  const label = watching() ? meta.stepsLabel : meta.watchedLabel;
  write(label.toUpperCase(), K.x + 18, K.y + 28, { size: 9.5, weight: 800, colour: P.faint });

  watch.steps.forEach((s, i) => {
    const y = K.y + K.top + 10 + i * (K.rowH + K.gap);
    const x = K.x + 11;
    const w = K.w - 22;

    const done = state.phase === 'watch' ? i < state.step
      : state.picks[i] !== undefined;
    const now = state.phase === 'watch' ? i === state.step : i === state.step && state.phase === 'trial';
    const pick = state.picks[i];
    const right = pick?.right;

    const tint = state.phase === 'trial' && done
      ? (right ? P.mintTint : P.redTint)
      : now ? P.focus : done ? P.soft : P.soft;
    fillRounded(x, y, w, K.rowH, 11, tint);
    if (now) strokeRounded(x, y, w, K.rowH, 11, P.focusEdge, 1.6);

    /* the marker: a number, a tick, or how it went */
    const mx = x + 26;
    const my = y + K.rowH / 2;
    if (state.phase === 'trial' && done) {
      disc(mx, my, 12, right ? P.mintInk : P.redInk);
      if (right) tick(mx, my, 7, '#fff', 2);
      else {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx - 4, my - 4); ctx.lineTo(mx + 4, my + 4);
        ctx.moveTo(mx + 4, my - 4); ctx.lineTo(mx - 4, my + 4);
        ctx.stroke();
      }
    } else if (done) {
      disc(mx, my, 12, P.focusEdge);
      tick(mx, my, 7, '#fff', 2);
    } else {
      ring(mx, my, 12, P.line, 1.6);
      write(String(i + 1), mx, my + 4, { size: 11, weight: 800, colour: P.faint, align: 'center' });
    }

    writeFit(s.name, x + 46, my + 1, w - 58,
      { size: 13, weight: 800, colour: done || now ? P.ink : P.dim });
    if (state.phase === 'watch' && i === state.step) {
      write(ui.watchMove.replace('{n}', String(i + 1)).replace('{total}', String(watch.steps.length)),
        x + 46, my + 16, { size: 10.5, weight: 700, colour: P.focusEdge });
    }
  });

  write(meta.disclaimer, K.x + 18, view.board.h - 26, { size: 9.5, weight: 600, colour: P.faint });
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
  drawScene(now);
  drawSide();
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
   Beat one — watching somebody good
   ============================================================ */
function startWatch() {
  state.run += 1;
  state.phase = 'watch';
  state.step = 0;
  clearScene();
  setScene(watch.steps[0].scene);
  render();
}

/** The learner's own pace: this only happens when they press for it. */
function nextWatchStep() {
  if (state.step + 1 < watch.steps.length) {
    state.step += 1;
    setScene(watch.steps[state.step].scene);
    render();
    return;
  }
  state.phase = 'handover';
  render();
}

/* ============================================================
   Beat two — your turn, different room
   ============================================================ */
function startTrial() {
  state.run += 1;
  state.phase = 'trial';
  state.step = 0;
  state.picks = [];
  state.result = '';
  clearScene();
  bridge.progress(0.5, { phase: 'trial' });
  render();
}

async function choose(optionId) {
  if (state.phase !== 'trial' || state.result) return;
  const run = state.run;
  const step = trial.steps[state.step];
  const o = step.options.find((x) => x.id === optionId);
  if (!o) return;

  state.picks[state.step] = { id: o.id, right: Boolean(o.right), copied: Boolean(o.copied), text: o.result };
  setScene(o.scene);
  state.result = o.result;
  render();

  await wait(rules.resultMs);
  if (run !== state.run) return;

  state.result = '';
  if (state.step + 1 < trial.steps.length) {
    state.step += 1;
    render();
    return;
  }
  finish();
}

function finish() {
  state.phase = 'done';
  const right = state.picks.filter((p) => p.right).length;
  const copied = state.picks.some((p) => p.copied);

  bridge.complete({
    passed: right === trial.steps.length,
    score: right / trial.steps.length,
    detail: { right, copied, picks: state.picks.map((p) => p.id) },
  });

  showResult({
    passed: right === trial.steps.length,
    title: right === trial.steps.length ? result.titleAll
      : copied ? result.titleCopied
        : result.title.replace('{n}', String(right)),
    summary: result.summary,
    points: [
      ...trial.steps.map((s, i) => {
        const p = state.picks[i];
        const name = watch.steps[i].name;
        return (p.right ? result.rightLine : result.wrongLine)
          .replace('{name}', name)
          .replace('{text}', p.text);
      }),
      copied ? result.copied : state.picks[trial.steps.length - 1]?.right ? result.mastered : null,
      result.taste,
      `<i>${result.note}</i>`,
    ].filter(Boolean),
    actions: [
      { label: ui.closeCta, kind: 'ghost' },
      { label: ui.againCta, kind: 'primary', onClick: () => startTrial() },
    ],
  });
  render();
}

function restart() {
  document.querySelector('.scrim')?.remove();
  state.run += 1;
  state.phase = 'intro';
  state.step = 0;
  state.picks = [];
  state.result = '';
  clearScene();
  render();
  bridge.restart();
}

/* ============================================================
   The panel along the bottom
   ============================================================ */
function render() {
  if (state.phase === 'intro') {
    bottomEl.replaceChildren(el('div.deck', {}, [
      el('div.lead', {}, watch.intro),
      el('div.sub', {}, `${watch.who} · ${watch.setting}`),
      el('div.row', {}, [
        el('div.grow', {}),
        el('button.btn.ghost', { type: 'button', onClick: () => startTrial() }, watch.skipCta),
        el('button.btn.primary', { type: 'button', onClick: () => startWatch() }, watch.startCta),
      ]),
    ]));
    regionDirty = true;
    return;
  }

  if (state.phase === 'watch') {
    const s = watch.steps[state.step];
    const last = state.step + 1 >= watch.steps.length;
    const through = ((state.step + 1) / watch.steps.length) * 100;
    bottomEl.replaceChildren(el('div.deck', {}, [
      el('div.cap', {}, s.caption),
      el('div.why', {}, [el('b', {}, ui.whyLabel), el('span', {}, s.why)]),
      el('div.barline', {}, el('i', { style: `width:${through}%` })),
      el('div.row', {}, [
        el('div.grow', {}, ui.watchMove
          .replace('{n}', String(state.step + 1))
          .replace('{total}', String(watch.steps.length))),
        el('button.btn.ghost', { type: 'button', onClick: () => startTrial() }, watch.skipCta),
        el('button.btn.primary', { type: 'button', onClick: () => nextWatchStep() },
          last ? watch.lastCta : watch.nextCta),
      ]),
    ]));
    regionDirty = true;
    return;
  }

  if (state.phase === 'handover') {
    bottomEl.replaceChildren(el('div.deck', {}, [
      el('div.lead', {}, watch.closing),
      el('div.sub', {}, trial.intro),
      el('div.row', {}, [
        el('div.grow', {}),
        el('button.btn.ghost', { type: 'button', onClick: () => startWatch() }, watch.againCta),
        el('button.btn.primary', { type: 'button', onClick: () => startTrial() }, watch.doneCta),
      ]),
    ]));
    regionDirty = true;
    return;
  }

  if (state.phase === 'done') {
    bottomEl.replaceChildren(el('div.deck', {}, [
      el('div.lead', {}, trial.closing),
    ]));
    regionDirty = true;
    return;
  }

  const step = trial.steps[state.step];
  bottomEl.replaceChildren(el('div.deck', {}, [
    el('div.sub', {}, ui.yourMove
      .replace('{n}', String(state.step + 1))
      .replace('{total}', String(trial.steps.length))),
    state.result ? el('div.said', {}, state.result) : el('div.lead', {}, step.says),
    el('div.opts', {}, step.options.map((o) => el('button.opt', {
      type: 'button',
      disabled: state.result ? true : null,
      onClick: () => choose(o.id),
    }, o.label))),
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

window.__mastery = { state, scene, startWatch, startTrial, choose, restart };

requestAnimationFrame(() => { hideLoading(); bridge.ready(); });
