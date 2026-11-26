/* ============================================================
   Content for "Give learners a taste of mastery".

   Two minutes, two collapses.

   First you watch one. Somebody who has done this a hundred times
   handles a cardiac arrest in a supermarket aisle, and you see the
   whole thing at the speed it actually happens — every move named
   as it is made, with the one line of reasoning behind it. You do
   nothing. That is the taste: this is what competent looks like,
   and it is not complicated, it is just ordered.

   Then it is you, in a different room, with a different casualty.
   The first four moves are the same four you watched. The fifth
   one is not, because she is breathing — and copying the thing you
   just saw would be the wrong answer. Mastery is knowing which
   part of the sequence the situation changes.

   This is a demonstration of a learning design. It is not first
   aid training, and nobody should use it to decide what to do for
   a real person.

   EVERY learner-facing string and every tunable number is here.
   ============================================================ */

export const meta = {
  eyebrow: 'First aid — two collapses, two minutes',
  title: 'Watch it done properly. Then it is you.',
  disclaimer: 'A demonstration of a learning design, not first aid training. Learn this properly on a real course.',
  watchBadge: 'Watching',
  doBadge: 'Your turn',
  stepsLabel: 'The five moves',
  watchedLabel: 'What you watched',
  settingLabel: 'Where you are',
};

/* ------------------------------------------------------------------
   Beat one. It plays itself. The learner's only job is to watch
   somebody good do it, fast, in order.
   ------------------------------------------------------------------ */
export const watch = {
  setting: 'Supermarket, aisle four',
  who: 'The first aider on shift · nine years doing it',
  intro: 'A man in his fifties goes down by the chiller. The first aider is two aisles away and gets there in eleven seconds.',
  startCta: 'Watch the first aider take it',
  skipCta: 'Skip to your turn',
  againCta: 'Watch it again',
  doneCta: 'Now you try',
  /* The watch beat waits for the learner. Nothing about somebody
     else being fluent is improved by rushing you past it. */
  nextCta: 'Next move',
  lastCta: 'That is all five',
  closing: 'Four minutes later the crew take over. He is in A&E within the hour, and he walks out of it on the Thursday.',
  steps: [
    {
      id: 'danger',
      name: 'Danger',
      caption: 'The first aider stops a step short and looks at the floor before looking at the man.',
      why: 'A second casualty on the floor helps nobody. The spill goes in their head before anything else does.',
      scene: { hazard: 'seen', responder: 'standing' },
    },
    {
      id: 'response',
      name: 'Response',
      caption: '“Can you hear me? Open your eyes for me.” They shake both shoulders, firmly.',
      why: 'Everything after this depends on the answer. They ask it properly rather than hoping.',
      scene: { responder: 'head', response: true },
    },
    {
      id: 'help',
      name: 'Shout for help',
      caption: '“You — call 999, put it on speaker. You — the green box by the till. Go.”',
      why: 'Two people, two jobs, named out loud. They never leave the man to fetch anything themselves.',
      scene: { bystanderGone: true, phone: true },
    },
    {
      id: 'airway',
      name: 'Airway and breathing',
      caption: 'Head tilted, chin lifted. A cheek by the mouth, eyes on the chest. Ten seconds, counted.',
      why: 'Ten seconds is the whole decision. Everything that happens next hangs on what they see here.',
      scene: { responder: 'head', airway: true, listening: true },
    },
    {
      id: 'act',
      name: 'Act on what you found',
      caption: 'Not breathing. Heel of the hand on the centre of the chest, and they start, hard and fast.',
      why: 'They did not decide this in advance. The ten seconds decided it for them.',
      scene: { responder: 'chest', compressions: true, defib: 'coming' },
    },
  ],
};

/* ------------------------------------------------------------------
   Beat two. Same five moves, a different room, and a casualty who
   is breathing — so the move you just watched is the wrong one.
   ------------------------------------------------------------------ */
export const trial = {
  setting: 'Meeting room, third floor',
  intro: 'Hannah goes quiet mid-sentence and slides sideways out of her chair. Two colleagues are in the room with you. You are the first aider on this floor.',
  prompt: 'Pick the next move.',
  steps: [
    {
      id: 'danger',
      says: 'She is on the floor between the table and the wall. Her chair has gone over with her.',
      options: [
        {
          id: 'straight', label: 'Go straight to her — every second counts',
          scene: { responder: 'head' },
          result: 'You get to her fast, and you go down on the chair leg on the way. Nothing serious, and it could have been.',
        },
        {
          id: 'check', right: true, label: 'Look at the space around her first, and move the chair',
          scene: { hazard: 'seen', responder: 'standing' },
          result: 'Chair out of the way, room clear, and now you can work without watching your own feet. One second, well spent.',
        },
        {
          id: 'move', label: 'Drag her out into the corridor where there is more room',
          scene: { responder: 'head' },
          result: 'You move somebody you have not assessed yet, before you know what is wrong with her.',
        },
      ],
    },
    {
      id: 'response',
      says: 'She is on her back, eyes closed, not moving.',
      options: [
        {
          id: 'shake', right: true, label: 'Shout at her and shake both shoulders firmly',
          scene: { responder: 'head', response: true },
          result: 'Nothing. No sound, no movement — and now you know that for certain, rather than assuming it.',
        },
        {
          id: 'water', label: 'Get some water from the table and dab her face',
          scene: { responder: 'head' },
          result: 'Nothing happens, except that twenty seconds go by and you still do not know whether she can hear you.',
        },
        {
          id: 'wait', label: 'Give her a moment — she may have just fainted',
          scene: { responder: 'standing' },
          result: 'She may well have. You now have no idea, and the clock is running either way.',
        },
      ],
    },
    {
      id: 'help',
      says: 'She does not respond. There are two people in the doorway watching you.',
      options: [
        {
          id: 'alone', label: 'Handle it yourself — they will only be in the way',
          scene: { responder: 'head' },
          result: 'You are now the only person doing anything, and you cannot phone and work at the same time.',
        },
        {
          id: 'fetch', label: 'Go and get the defib from reception yourself',
          scene: { responder: 'away' },
          result: 'You leave her on the floor with two people who have not been told to do anything.',
        },
        {
          id: 'send', right: true, label: 'Point at each of them: one calls 999 on speaker, one fetches the defib',
          scene: { bystanderGone: true, phone: true, responder: 'head' },
          result: 'Named, not asked. Both of them move, 999 is on speaker beside you, and you have not left her side.',
        },
      ],
    },
    {
      id: 'airway',
      says: '999 are on the line and asking you what you can see.',
      options: [
        {
          id: 'pulse', label: 'Feel her wrist for a pulse and report it',
          scene: { responder: 'head' },
          result: 'You spend fifteen seconds on a wrist, under pressure, and finish no more certain than you started.',
        },
        {
          id: 'look', right: true, label: 'Tilt the head, lift the chin, and watch the chest for ten seconds',
          scene: { responder: 'head', airway: true, listening: true },
          result: 'Her chest rises. Twice, evenly, while you count. She is breathing — and that changes what comes next.',
        },
        {
          id: 'mirror', label: 'Hold a phone screen by her mouth to see if it mists',
          scene: { responder: 'head' },
          result: 'A trick from television. Meanwhile her chest has been in front of you the whole time, moving.',
        },
      ],
    },
    {
      id: 'act',
      says: 'She is unresponsive, and she is breathing.',
      options: [
        {
          id: 'cpr', label: 'Start chest compressions, the way you watched the first aider do it',
          scene: { responder: 'chest', compressions: true },
          result: 'You copied the move instead of the method. She is breathing — the ten seconds told you so, and you did it anyway.',
          copied: true,
        },
        {
          id: 'sit', label: 'Lift her into the chair so she is more comfortable',
          scene: { responder: 'head' },
          result: 'Sat up and unconscious, her airway is yours to hold open for as long as she stays like that.',
        },
        {
          id: 'recovery', right: true, label: 'Roll her into the recovery position and stay with her',
          scene: { responder: 'head', recovery: true, phone: true },
          result: 'On her side, airway open, you beside her with 999 still on speaker. Now you watch her chest until the crew arrive.',
        },
      ],
    },
  ],
  closing: 'The crew are in the room in nine minutes.',
};

/* ------------------------------------------------------------------
   The numbers worth moving.
   ------------------------------------------------------------------ */
export const rules = {
  resultMs: 2000,       // how long your consequence sits before the next move
  compressionMs: 545,   // one compression, about 110 a minute
};

export const ui = {
  yourMove: 'Move {n} of {total}',
  watchMove: 'Move {n} of {total}',
  whyLabel: 'Why',
  closeCta: 'Close',
  againCta: 'Try it again',
  doneCta: 'See how you did',
};

/* ------------------------------------------------------------------
   The ending.
   ------------------------------------------------------------------ */
export const result = {
  titleAll: 'Five out of five, and you changed the one that had to change',
  title: '{n} of the five moves matched',
  titleCopied: 'You copied the sequence, including the part that did not apply',
  summary: 'Same five moves, different room, different casualty. Four of them were identical to the ones you watched. One of them could not be.',
  rightLine: '<b>{name}</b> — {text}',
  wrongLine: '<b>{name}</b> — {text}',
  copied: '<b>That last one is the whole point.</b> The first aider started compressions because their ten seconds found no breathing. Yours found breathing. The move was never the lesson — the check was.',
  mastered: '<b>You did not copy the first aider, you understood them.</b> The first four were theirs, move for move. The fifth was yours, because your casualty was not their casualty.',
  taste: '<b>You were shown what good looked like before anybody asked you to be good.</b> Two minutes of watching somebody fluent, and then the same shape of problem with the support taken away — which is a different feeling entirely from being told what you are about to learn.',
  note: 'A demonstration of a learning design, not first aid training. Learn this properly on a real course.',
};

/* ------------------------------------------------------------------
   Looks.
   ------------------------------------------------------------------ */
export const palette = {
  blue: '#2757e2',
  mint: '#5fe0b0',
  amber: '#e0a32a',
  red: '#e0234e',
  ink: '#10131A',
  dim: '#4B5162',
  faint: '#8891A3',
  line: '#E4E7EF',
  paper: '#FFFFFF',
  soft: '#F4F6FA',
  wall: '#EDF0F7',

  room: '#E6EAF3',
  roomDark: '#D3D9E6',
  floor: '#CFD6E3',
  floorLine: '#BCC5D6',

  skin: '#E8B591',
  skinShade: '#D59F79',
  hairA: '#3B2A1F',
  hairB: '#2B2320',
  casualty: '#9AA6BC',
  casualtyDark: '#808DA6',
  responder: '#2757e2',
  responderDark: '#1B41B4',
  bystander: '#7E8AA3',

  hazard: '#F0B429',
  hazardTint: 'rgba(240,180,41,0.28)',
  phone: '#1F2430',
  phoneOn: '#5FE0B0',
  defib: '#12A177',
  focus: 'rgba(39,87,226,0.14)',
  focusEdge: '#2757e2',

  mintTint: '#EAFBF4',
  mintInk: '#12A177',
  redTint: '#FDECF0',
  redInk: '#B51C40',
  shade: 'rgba(16,19,26,0.08)',
};

export const view = {
  board: { w: 1004, h: 520 },
  maxScale: 1.26,
  minRegion: { w: 300, h: 150 },
  fontFamily: 'Urbanist, "Segoe UI", system-ui, -apple-system, sans-serif',

  scene: { x: 2, y: 2, w: 668, floorY: 384 },
  side: { x: 684, y: 2, w: 318, top: 44, rowH: 54, gap: 7 },
};

export const timing = {
  fade: 280,
  move: 420,
};
