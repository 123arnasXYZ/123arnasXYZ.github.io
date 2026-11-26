/* ============================================================
   Content for "Give learners a rival".

   The rival is the person on the other side of the table.

   You are in a Band 6 panel interview. The chair is not here to be
   convinced — they are here to find out whether you are ready, and
   they will go looking. Every answer either closes something or
   opens something, and what they do next depends entirely on which.

   Answer with something concrete and they accept it and move to a
   harder question. Answer vaguely and they do not move on: they
   come straight back at the same thing, harder, and if you dodge it
   twice they write it down. Overclaim and they test the claim.

   Their notepad is on screen the whole time. That is deliberate —
   an opponent you cannot read is just a quiz with a frown on it,
   and the thing worth practising here is noticing what the person
   opposite has already decided about you.

   EVERY learner-facing string and every tunable number is here.
   ============================================================ */

export const meta = {
  eyebrow: 'Band 6 panel — 2:10pm, the second interview',
  title: 'The chair is not here to be convinced. They are here to find out.',
  notesLabel: 'What the chair has written down',
  roomLabel: 'In the room',
  askLabel: 'The chair',
  youLabel: 'You',
  probeTag: 'Coming back at it',
  openTag: 'Not asked yet',
};

export const chair = {
  role: 'Panel chair',
  line: 'Two grades above you · has read your form twice',
  opening: 'Thanks for coming back in. I have read the form, so I am not going to ask you to talk me through it. I want to get at a few things.',
  startCta: 'Sit down',
};

/* ------------------------------------------------------------------
   The four things they came in to settle. Each one is a question, and
   each one has a harder version of itself for when you are vague.

   kind  solid — concrete, checkable, yours
         vague — true, and impossible to do anything with
         over  — a bigger claim than you can stand behind
   ------------------------------------------------------------------ */
export const topics = [
  {
    id: 'turnaround',
    note: 'Can evidence what they have actually done',
    ask: 'Tell me about something you turned around. Not the team — you.',
    options: [
      {
        id: 'numbers', kind: 'solid',
        label: 'The returns backlog: 1,900 cases, down to under 200 in six weeks, and here is how',
        reply: 'Right. Nineteen hundred to two hundred. Who was doing the work?',
        react: 'They write the number down before you have finished the sentence.',
      },
      {
        id: 'we', kind: 'vague',
        label: 'We improved how the team handled the backlog and things got a lot better',
        reply: 'We. Alright — what did you do?',
        react: 'They stop writing and look up, which is worse than them writing.',
      },
      {
        id: 'saved', kind: 'over',
        label: 'Honestly, that service would have gone under without me',
        reply: 'Would it? Who else was in the room when it was decided?',
        react: 'A pause, and the faintest movement at the corner of their mouth.',
      },
    ],
    probe: {
      ask: 'I will ask it again, and I would like a number in the answer. What did you change?',
      options: [
        {
          id: 'own', kind: 'solid',
          label: 'I rebuilt the triage rules and took the daily call myself — 1,900 to 200 in six weeks',
          reply: 'Thank you. That is the answer I was after the first time.',
          react: 'They go back to writing, and underline something.',
        },
        {
          id: 'still', kind: 'vague',
          label: 'It was a team effort, and I would not want to take the credit for it',
          reply: 'Modesty is lovely. It is also the second time I have asked.',
          react: 'They write one short word and move on. You do not get to see it.',
        },
        {
          id: 'turn', kind: 'solid',
          label: 'Fair — I set the priority order and I chased the twelve oldest cases personally',
          reply: 'Good. That I can put in the notes.',
          react: 'A small nod. The pen moves again.',
        },
      ],
    },
  },
  {
    id: 'people',
    note: 'Has managed somebody who was struggling',
    ask: 'Band 6 means carrying people who are having a bad quarter. Tell me about one.',
    options: [
      {
        id: 'real', kind: 'solid',
        label: 'One of mine missed three deadlines. I found out why first, then changed what he was carrying',
        reply: 'And did it work?',
        react: 'They let the silence sit there to see whether you fill it with the truth.',
      },
      {
        id: 'support', kind: 'vague',
        label: 'I am a very supportive manager and I always make time for my people',
        reply: 'Everybody says that. Give me the one you handled badly, then.',
        react: 'They have heard that sentence eleven times today and it shows.',
      },
      {
        id: 'never', kind: 'over',
        label: 'I have not really had that — my team tend to perform',
        reply: 'In four years? Then either you have been lucky or somebody has been hiding it from you.',
        react: 'They write something immediately. It is not long.',
      },
    ],
    probe: {
      ask: 'Try again. One person, what you got wrong, and what you did about it.',
      options: [
        {
          id: 'admit', kind: 'solid',
          label: 'I left it three weeks because I did not want the conversation. By then he had stopped asking for help',
          reply: 'That is a real answer. What did you do differently after it?',
          react: 'The pen stops. They are listening properly now.',
        },
        {
          id: 'dodge', kind: 'vague',
          label: 'Nothing springs to mind, to be honest',
          reply: 'Alright. We will come back to that in the notes.',
          react: 'They write a line, close that part of the form, and look at the next question.',
        },
        {
          id: 'small', kind: 'solid',
          label: 'I handled a rota complaint over email that should have been a conversation, and it escalated',
          reply: 'Small, but honest. That counts.',
          react: 'A short nod, and they write it.',
        },
      ],
    },
  },
  {
    id: 'business',
    note: 'Knows what is actually coming next year',
    ask: 'What is the biggest risk to this service next year?',
    options: [
      {
        id: 'specific', kind: 'solid',
        label: 'Losing the two staff who hold the out-of-hours rota together — it is in the workforce paper',
        reply: 'It is. Page eleven. What would you do about it?',
        react: 'They sit back slightly. You have read the thing they wrote.',
      },
      {
        id: 'generic', kind: 'vague',
        label: 'Budgets, really. Everything comes back to funding in the end',
        reply: 'Everything does. What, specifically, in this service?',
        react: 'That answer would have fitted any job in the building and they know it.',
      },
      {
        id: 'flat', kind: 'over',
        label: 'Honestly, I think the service is in good shape — I would not change much',
        reply: 'We are nine per cent over on waiting times. Is that good shape?',
        react: 'They turn a page, find a figure, and read it out without looking up.',
      },
    ],
    probe: {
      ask: 'Name one thing in this service, from this year, that worries you.',
      options: [
        {
          id: 'rota', kind: 'solid',
          label: 'The out-of-hours rota depends on two people and neither has cover',
          reply: 'Yes. That is the one that keeps me up as well.',
          react: 'They write it, and for the first time they write quickly.',
        },
        {
          id: 'shrug', kind: 'vague',
          label: 'I would need to be in the role before I could say',
          reply: 'The person we appoint will need an opinion before they are in the role.',
          react: 'That goes in the notes. You watch it go in.',
        },
        {
          id: 'waits', kind: 'solid',
          label: 'The waiting-time figure, and that we are explaining it rather than fixing it',
          reply: 'Go on. That is the more uncomfortable answer and it is the better one.',
          react: 'They look up and hold it for a second longer than is comfortable.',
        },
      ],
    },
  },
  {
    id: 'self',
    note: 'Knows what they are not good at yet',
    ask: 'Last one. What will you be worst at, in this job, on day one?',
    options: [
      {
        id: 'honest', kind: 'solid',
        label: 'Finance. I can read a budget but I have never built one, and I would want the first month with your accountant',
        reply: 'That is the right answer and the right plan. Noted.',
        react: 'They write the whole of that one down.',
      },
      {
        id: 'humble', kind: 'vague',
        label: 'Probably that I care too much and take work home with me',
        reply: 'That is a strength dressed up for an interview. Shall we try again?',
        react: 'They put the pen down entirely, which is the worst thing yet.',
      },
      {
        id: 'nothing', kind: 'over',
        label: 'Nothing I cannot pick up quickly enough',
        reply: 'Everybody is worst at something on day one. The ones who say otherwise are the ones who need the most managing.',
        react: 'They write a single word and underline it twice.',
      },
    ],
    probe: {
      ask: 'One thing you cannot do yet. Name it.',
      options: [
        {
          id: 'budget', kind: 'solid',
          label: 'Building a budget from nothing. I would need help with my first one',
          reply: 'Good. That is the kind of thing we can plan around.',
          react: 'They pick the pen back up.',
        },
        {
          id: 'none', kind: 'vague',
          label: 'I genuinely think I am ready for all of it',
          reply: 'Then this will be the shortest development conversation I have had.',
          react: 'They stop writing for the rest of the interview.',
        },
        {
          id: 'people2', kind: 'solid',
          label: 'Difficult conversations. I put them off, and this job is made of them',
          reply: 'At least you know where it is. Thank you.',
          react: 'A long look, then a short note.',
        },
      ],
    },
  },
];

/* ------------------------------------------------------------------
   How the chair plays. Not a script — a short set of rules about what
   a vague answer earns you.
   ------------------------------------------------------------------ */
export const rules = {
  /* A vague or overclaimed answer is probed once, there and then. */
  probeOnce: true,
  /* Dodge the probe as well and it goes in the notes against you. */
  verdict: {
    strong: 3,     // solid on this many topics → appointable
    some: 2,       // → appointable with development
  },
};

export const ui = {
  waiting: 'Your answer.',
  probing: 'They are not moving on.',
  settled: 'That one is settled. Next.',
  endCta: 'Leave the room',
  closeCta: 'Close',
  againCta: 'Sit it again',
  marks: {
    open: 'Not asked yet',
    good: 'Satisfied',
    doubt: 'Went in against you',
  },
};

/* ------------------------------------------------------------------
   The decision.
   ------------------------------------------------------------------ */
export const result = {
  titleStrong: 'Appointable. The chair is recommending you.',
  titleSome: 'Appointable with development',
  titleNo: 'Not this time',
  summaryStrong: 'You gave something checkable on {n} of the four, and when they came back at you, you had an answer ready.',
  summarySome: 'Two of the four held up. The others are written down as things to work on, in their words, not yours.',
  summaryNo: 'They asked four things and came back at {p} of them. The notes are mostly about what you did not say.',
  noteLine: '<b>{note}</b> — {state}',
  probedLine: '<b>They came back at you {p}.</b> Every one of those was an answer that was true and unusable — and the second ask is always harder than the first, because by then they have decided what they are looking for.',
  cleanLine: '<b>They never had to ask twice.</b> Every answer had something checkable in it, so the interview stayed on their questions instead of turning into an audit of one of your answers.',
  readable: '<b>You could see the notepad the whole time.</b> That is not how a real panel works, and it is exactly why it is worth practising this way: the skill is noticing what the person opposite has already decided, from the pen, the pause and the follow-up.',
  lesson: '<b>A rival is better than a quiz because a rival responds.</b> The same four questions, asked by somebody who adapts to what you just said, are a completely different experience from four questions with three answers each — and you cannot learn your way through it by recognising the right-sounding option.',
};

/* ------------------------------------------------------------------
   Looks.
   ------------------------------------------------------------------ */
export const palette = {
  blue: '#2757e2',
  blueSoft: '#E7EDFE',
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

  desk: '#CBB79A',
  deskDark: '#B49F82',
  skin: '#D9A078',
  skinShade: '#C08A64',
  hair: '#2E2A27',
  hairLight: '#403A35',
  suit: '#39414E',
  suitDark: '#2A313C',
  shirt: '#F2F4F8',
  mouth: '#7E3B46',
  eye: '#241F1C',

  pad: '#FFFDF5',
  padLine: '#E8E2CE',
  pen: '#2A313C',

  bubbleThem: '#FFFFFF',
  mintTint: '#EAFBF4',
  mintInk: '#12A177',
  redTint: '#FDECF0',
  redInk: '#B51C40',
  amberInk: '#9A6B08',
  shade: 'rgba(16,19,26,0.08)',
};

export const view = {
  board: { w: 1004, h: 520 },
  maxScale: 1.26,
  minRegion: { w: 300, h: 150 },
  fontFamily: 'Urbanist, "Segoe UI", system-ui, -apple-system, sans-serif',

  room: { x: 2, y: 2, w: 596, cx: 190, cy: 196, r: 60, deskY: 360 },
  pad: { x: 614, y: 2, w: 388, top: 46, rowH: 74, gap: 9 },
};

export const timing = {
  typeMs: 900,
  readMs: 1500,
  faceMs: 480,
  blinkEveryMs: 4800,
  blinkMs: 150,
  penMs: 900,
};
