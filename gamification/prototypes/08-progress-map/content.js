/* ============================================================
   Content for "Make progress impossible to miss".

   Four circles and a bar. One is open, the rest are locked, and
   every time you finish one the next one opens and the bar moves.
   That is the whole prototype — deliberately. The idea does not
   need a scenario to be demonstrated, it needs you to be able to
   see, without reading anything, exactly how far along you are
   and what opens next.

   EVERY learner-facing string and every tunable number is here.
   ============================================================ */

export const meta = {
  eyebrow: 'Four steps',
  title: 'Every step shows you where you are and what opens next.',
  barLabel: 'Progress',
  countLabel: '{done} of {total}',
  nextPrompt: 'Step {n} is open. Click it.',
  donePrompt: 'All four done.',
  lockedToast: 'Step {n} is locked until you finish step {m}.',
  restartCta: 'Start again',
};

/* The four steps. Add a fifth and the bar, the row and the
   connectors all follow it. */
export const steps = [
  { id: 1, label: '1' },
  { id: 2, label: '2' },
  { id: 3, label: '3' },
  { id: 4, label: '4' },
];

export const result = {
  title: 'Four of four',
  summary: 'Nothing here was hidden. You could see what was done, what was open and what was still shut, the whole way along.',
  points: [
    '<b>The bar moved every single time.</b> Progress that only appears at the end is not progress anybody can feel — it is a score.',
    '<b>Locked is as useful as done.</b> Seeing the steps you have not reached yet is what makes the one you are on feel like somewhere on a route rather than just the next screen.',
    '<b>The next step opened itself.</b> Nobody had to be told where to click, because the only thing that moved was the thing to click.',
  ],
  again: 'Do it again',
  close: 'Close',
};

/* ------------------------------------------------------------------
   Looks.
   ------------------------------------------------------------------ */
export const palette = {
  blue: '#2757e2',
  blueDark: '#1B41B4',
  blueSoft: '#E7EDFE',
  mint: '#5fe0b0',
  mintInk: '#12A177',
  mintTint: '#EAFBF4',
  ink: '#10131A',
  dim: '#4B5162',
  faint: '#8891A3',
  line: '#E4E7EF',
  paper: '#FFFFFF',
  soft: '#F4F6FA',
  wall: '#EDF0F7',

  track: '#E4E7EF',
  locked: '#EDF0F6',
  lockedEdge: '#D7DCE8',
  lockedInk: '#A6AEBE',
  shade: 'rgba(16,19,26,0.08)',
};

export const view = {
  board: { w: 1004, h: 420 },
  maxScale: 1.3,
  minRegion: { w: 300, h: 150 },
  fontFamily: 'Urbanist, "Segoe UI", system-ui, -apple-system, sans-serif',

  bar: { x: 90, y: 104, w: 824, h: 20 },
  row: { y: 272, from: 170, to: 834, r: 48 },
};

export const timing = {
  bar: 620,        // the bar catching up after a step
  pop: 420,        // a step landing as done
  unlock: 520,     // the next one opening
  pulse: 1600,     // the ring around whatever is open now
};
