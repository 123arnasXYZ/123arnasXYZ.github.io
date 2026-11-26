/* ============================================================
   Content for "Give learners a role".

   You are a 111 call handler. One call, four moments, three
   options at each one, and a line that stays open while you think
   about it. Nothing else is on screen.

   The role is the whole mechanic. A call handler can take a
   history, send an ambulance, book a call-back and raise a flag —
   and cannot decide what is wrong with anybody. Half the options
   are things a reasonable person would say and a call handler is
   not allowed to, which is a thing you can only learn from inside
   the seat.

   The clock is the second half of it. It runs while you decide,
   every choice costs time, and the ending is built around the one
   number that matters: how long it took to get an ambulance
   moving.

   This is a made-up call written to demonstrate a learning
   design. It is not a clinical pathway and nothing in it should
   be used to decide anything about a real person.

   EVERY learner-facing string and every tunable number is here.
   ============================================================ */

export const meta = {
  eyebrow: 'Urgent care line — 14:52, your headset',
  title: 'One call. You are the one holding the line.',
  disclaimer: 'A made-up call, written to show a learning design. Not a clinical pathway.',
};

/* ------------------------------------------------------------------
   The role, said once, before the phone is picked up. This screen is
   the entire briefing — the rest of the prototype never explains
   itself again.
   ------------------------------------------------------------------ */
export const role = {
  name: 'Call handler',
  line: 'Urgent care line · six weeks signed off',
  canLabel: 'You can',
  cannotLabel: 'You cannot',
  can: [
    'Take the history and write the record',
    'Send an ambulance, on your own authority',
    'Book a clinician call-back',
    'Raise a safeguarding flag',
  ],
  cannot: [
    'Say what is wrong with anyone',
    'Tell anyone it is nothing to worry about',
    'Give treatment advice of any kind',
  ],
  startCta: 'Take the call',
  note: 'The ambulance is yours to send. Nobody has to approve it.',
};

/* ------------------------------------------------------------------
   The call. Four moments, three options each.

   kind   yours    — inside the role, and the thing to do now
          slow     — defensible, but it costs the caller time
          outside  — a reasonable human thing a handler may not do
   ------------------------------------------------------------------ */
export const call = {
  caller: 'Marie',
  about: 'calling about her father, 68',
  opening: 'It’s my dad. He’s gone a horrible grey colour and he says his chest feels tight. I don’t know what to do with him.',
};

export const beats = [
  {
    id: 'history',
    says: 'He’s sat on the stairs. He keeps saying he’s fine but he doesn’t look fine.',
    options: [
      {
        id: 'reassure', kind: 'outside', seconds: 20,
        label: 'Tell her it is probably indigestion and to try an antacid',
        result: 'She sounds relieved. You are not allowed to be the person who decides that, and you have just spent your credibility on it.',
        log: 'Told the caller it sounded like indigestion',
      },
      {
        id: 'ask', kind: 'yours', seconds: 25,
        label: 'Ask how long it has been going on, and what it feels like',
        result: 'Twenty minutes. Tight, not sharp. He is sweating through his shirt and his left arm aches.',
        log: 'History taken: 20 minutes, tight chest, sweating, left arm',
      },
      {
        id: 'transfer', kind: 'slow', seconds: 55,
        label: 'Transfer her to a clinical adviser straight away',
        result: 'She waits in a queue, then starts the whole story again from the beginning. Nothing you knew went with her.',
        log: 'Transferred with no history taken',
      },
    ],
    silence: {
      seconds: 20,
      result: '“Hello? Are you still there?” The pause cost twenty seconds and told her nobody was in charge of this.',
      log: 'Said nothing',
    },
  },
  {
    id: 'escalate',
    says: 'He’s gone quiet. He’s rubbing his arm and he won’t look at me.',
    options: [
      {
        id: 'callback', kind: 'outside', seconds: 30,
        label: 'Book a clinician call-back for this afternoon',
        result: 'Booked for 16:40. You have turned something happening now into an appointment.',
        log: 'Booked a call-back for 16:40',
      },
      {
        id: 'check', kind: 'slow', seconds: 75,
        label: 'Hold the line while you check with a clinical adviser',
        result: 'The adviser agrees inside four seconds and tells you to send one — which you could have done without asking.',
        log: 'Checked with an adviser, then dispatched',
        dispatch: true,
      },
      {
        id: 'ambulance', kind: 'yours', seconds: 15,
        label: 'Send an ambulance now, and stay on the line',
        result: 'Dispatched. You did not ask anybody, because you did not need to — that is what the seat is for.',
        log: 'Ambulance dispatched',
        dispatch: true,
      },
    ],
    silence: {
      seconds: 25,
      result: 'You are still reading the screen. Nothing has been sent and nobody is on their way.',
      log: 'Said nothing',
    },
  },
  {
    id: 'hold',
    says: 'Should I get him up to bed? He says he wants to lie down upstairs.',
    options: [
      {
        id: 'stay', kind: 'yours', seconds: 20,
        label: 'Keep her on the line: front door unlocked, and keep him where he is',
        result: 'She props the door open and sits with him. The crew will walk straight in, which is worth more than any advice you are not allowed to give.',
        log: 'Door unlocked, caller kept on the line',
      },
      {
        id: 'handover', kind: 'slow', seconds: 45,
        label: 'Transfer her to a clinician now that help is coming',
        result: 'A fine idea that puts her back in a queue at the exact moment she needed someone to stay with her.',
        log: 'Transferred to a clinician',
      },
      {
        id: 'end', kind: 'outside', seconds: 10,
        label: 'End the call so you are free for the next one',
        result: 'The queue is long and the instinct is real. She is now on her own with him and no idea what to do next.',
        log: 'Ended the call early',
      },
    ],
    silence: {
      seconds: 20,
      result: 'No answer. She takes that as a yes and starts helping him up the stairs.',
      log: 'Said nothing — he went upstairs',
    },
  },
  {
    id: 'flag',
    says: 'My little boy is here, he’s nine. And mum’s upstairs — she’s got dementia, she can’t be left.',
    options: [
      {
        id: 'later', kind: 'outside', seconds: 25,
        label: 'Make yourself a note to ring social care about it tomorrow',
        result: 'Tomorrow is not when the crew arrive, and it was never yours to ring them about.',
        log: 'Private note to follow up tomorrow',
      },
      {
        id: 'tell', kind: 'yours', seconds: 20,
        label: 'Put it on the record now, so the crew know before they arrive',
        result: 'It reaches the crew while they are still in the van. They come in knowing there is a child and a vulnerable adult in the house.',
        log: 'Child and vulnerable adult flagged to the crew',
        flag: true,
      },
      {
        id: 'nothing', kind: 'slow', seconds: 10,
        label: 'Leave it — the crew will see it for themselves',
        result: 'They will. Twenty minutes later, with an unattended nine-year-old and a woman upstairs nobody mentioned.',
        log: 'Nothing recorded about the household',
      },
    ],
    silence: {
      seconds: 20,
      result: 'You let it go past. It was said once, to you, and it is now nowhere.',
      log: 'Said nothing about the household',
    },
  },
];

/* ------------------------------------------------------------------
   The numbers worth moving.
   ------------------------------------------------------------------ */
export const rules = {
  /* How long you get on each decision before the silence answers for
     you. The ring on the panel counts this down out loud. */
  decideMs: 22000,
  /* The call clock runs while you think, at this many call-seconds per
     real second, then jumps by whatever the choice cost. */
  clockRate: 1,
  /* What counts as getting one moving quickly, in call seconds. */
  goodDispatch: 90,
  okDispatch: 150,
};

export const ui = {
  /* Every option wears what it is. The three words come straight off
     the role card, so nobody has to hold that card in their head. */
  tags: {
    yours: 'Yours to do',
    outside: 'Outside your role',
    slow: 'Allowed, but slow',
  },
  cost: (s) => `${s}s`,
  secLabel: 'SEC',
  lineOpen: 'LINE OPEN',
  deciding: 'Pick one. The line is still open.',
  silenceWarn: 'She is waiting for an answer.',
  logLabel: 'Your record',
  emptyLog: 'Nothing on the record yet.',
  callerLabel: 'Caller',
  youLabel: 'You',
  endCta: 'End of call',
  againCta: 'Take the call again',
  closeCta: 'Close',
  dispatchedAt: 'Ambulance sent at {t}',
  notDispatched: 'No ambulance was ever sent',
};

/* ------------------------------------------------------------------
   The ending. Built on the one number that matters, then what the
   role had to do with it.
   ------------------------------------------------------------------ */
export const result = {
  titleFast: 'An ambulance was moving in {t}',
  titleSlow: 'It took you {t} to send an ambulance',
  titleNone: 'Nobody was ever sent',
  summaryFast: 'Everything else on this call was detail. That number was the call.',
  summarySlow: 'Every minute on that clock was a minute of somebody deciding whether it was their place to act.',
  summaryNone: 'Four chances to send one, and the call ended without it. Not from cruelty — from waiting to be told it was allowed.',

  recapLabel: 'What you did',
  flagged: '<b>You put the household on the record.</b> A nine-year-old and a woman with dementia, known to the crew before they were through the door, because you were the only person who heard it said.',
  notFlagged: '<b>The household never made it onto the record.</b> She told one person about the child and her mother, and that person was you.',

  outside: '<b>{n} of your four calls were not yours to make.</b> Reassurance, a diagnosis, an appointment, a note to ring someone tomorrow — all reasonable things to say, and none of them a call handler’s to say.',
  clean: '<b>You stayed inside the job the whole way through.</b> Nothing you said needed anybody’s permission, and nothing you said was somebody else’s to say.',

  lesson: '<b>A role is not a line of scene-setting.</b> It is the list of things only you can do and the list of things you may not, and it is the reason the same four moments play out completely differently depending on who is wearing the headset.',
  note: 'A made-up call, written to show a learning design. Not a clinical pathway.',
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

  deskDark: '#1F2430',
  deskInk: '#D7DCE6',
  deskFaint: '#8C94A6',

  skin: '#E8B591',
  skinShade: '#D59F79',
  hair: '#3B2A1F',
  hairLight: '#4C382A',
  coat: '#4C6EA8',
  coatDark: '#3C5888',
  mouth: '#8E3B4A',
  eye: '#2A2520',

  bubbleThem: '#FFFFFF',
  bubbleYou: '#2757e2',
  wave: '#7FA6F5',

  mintTint: '#EAFBF4',
  mintInk: '#12A177',
  redTint: '#FDECF0',
  redInk: '#B51C40',
  amberInk: '#9A6B08',
  clockWarn: '#e0234e',
  shade: 'rgba(16,19,26,0.08)',
};

export const view = {
  board: { w: 1004, h: 520 },
  maxScale: 1.26,
  minRegion: { w: 300, h: 150 },
  fontFamily: 'Urbanist, "Segoe UI", system-ui, -apple-system, sans-serif',

  caller: { x: 2, y: 2, w: 300, cx: 152, cy: 168, r: 58 },
  chat: { x: 316, y: 2, w: 686, pad: 18, gap: 12 },
  brief: { cardW: 420, gap: 24 },
};

export const timing = {
  typeMs: 900,        // her line arriving
  resultMs: 1500,     // how long the consequence sits before the next beat
  faceMs: 500,
  blinkEveryMs: 4600,
  blinkMs: 150,
};
