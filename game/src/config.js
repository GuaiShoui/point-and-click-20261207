// The Keeper's Light — a point-and-click deduction mystery.
// All story data in one place: clues, dialogue, endings. The state machine
// in state.js reads from here and never hard-codes a story fact.
export const GAME_TITLE = "The Keeper's Light";
export const GAME_SUBTITLE = 'A lighthouse mystery in three clues';

// The lamp's three-digit code. Each clue hides exactly one digit, and each
// digit is earned by reasoning, not by finding a number written on a wall:
//   logbook -> count the bells: three long, then one short  => 3 + 1 = 4
//   tide    -> high water at half past two                  => 2
//   lens    -> seven prisms to a ring                       => 7
export const CODE = [4, 2, 7];
export const MAX_WRONG = 3; // wrong codes dim the lamp; the third kills it

export const HOTSPOTS = {
  logbook: {
    id: 'logbook',
    label: 'Logbook',
    hint: 'The keeper’s logbook — its drawer is locked.',
    // Canvas position (x, y, radius) of the hotspot on the 1280x800 scene.
    x: 236, y: 592, r: 74,
    needsKey: true,
  },
  tide: {
    id: 'tide',
    label: 'Tide Table',
    hint: 'A tide table pinned to the wall, ink still fresh.',
    x: 1012, y: 268, r: 72,
    needsKey: false,
  },
  lens: {
    id: 'lens',
    label: 'The Great Lens',
    hint: 'The great Fresnel lens — cold glass, no light in it.',
    x: 640, y: 330, r: 110,
    needsKey: false,
  },
  lamp: {
    id: 'lamp',
    label: 'Lamp & Dial',
    hint: 'The lamp. Dry as a bone — and a brass dial of three wheels.',
    x: 640, y: 520, r: 66,
    needsKey: false,
  },
};

export const CLUES = {
  logbook: {
    title: 'Logbook — 14 March 1897',
    lines: [
      '“Storm of ’87. The Mary Anning went down off Gull Rock.”',
      '“We rang the bell for her: three long, then one short.”',
      '“Three long, then one short. I wrote it down so I would not forget.”',
    ],
    deduction: 'Three long bells, then one short: 3 + 1 = 4. The first digit is 4.',
    digit: 4,
  },
  tide: {
    title: 'Tide Table — this week',
    lines: [
      'High water: half past two in the morning, 4.7 metres.',
      'Low water: half past eight in the evening.',
      '“The tide turns twice a day, and the light must turn with it.”',
    ],
    deduction: 'High water comes at half past two. The second digit is 2.',
    digit: 2,
  },
  lens: {
    title: 'Lens Maker’s Plate',
    lines: [
      '“Fresnel lens, Paris, 1894. Seven prisms to a ring, nine rings.”',
      '“Seven to a ring. Count them yourself if you doubt me.”',
      '“A lens is only as honest as the hand that lights it.”',
    ],
    deduction: 'Seven prisms to a ring. The third digit is 7.',
    digit: 7,
  },
};

// Elias, the keeper. Dialogue is a small tree: the player picks a question,
// Elias answers, and the answer sometimes points at a hotspot.
export const DIALOGUE = {
  start: {
    speaker: 'Elias, the keeper',
    text: '“You’re late, assistant. The light’s out, a ship is due before dawn, and I’ve forgotten the combination — wrote it down in pieces, like a fool. The lamp is dry, too. You’ll have to work it out.”',
    choices: [
      { id: 'ask_code', label: '“Where did you hide the code?”' },
      { id: 'ask_lamp', label: '“Why is the lamp dry?”' },
      { id: 'ask_ship', label: '“What ship is coming?”' },
    ],
  },
  ask_code: {
    speaker: 'Elias, the keeper',
    text: '“Three places, three numbers. The logbook remembers the storm. The tide table knows the hour. The lens plate counts its own prisms. Put them together — in that order — and the dial will take them.”',
    choices: [
      { id: 'ask_lamp', label: '“Why is the lamp dry?”' },
      { id: 'ask_ship', label: '“What ship is coming?”' },
      { id: 'back', label: '“I’ll look around.”' },
    ],
  },
  ask_lamp: {
    speaker: 'Elias, the keeper',
    text: '“I let it run dry watching the gulls. There’s a can of kerosene in your kit — pour it in before you touch the dial, or you’ll be turning wheels on an empty lamp.”',
    choices: [
      { id: 'ask_code', label: '“Where did you hide the code?”' },
      { id: 'ask_ship', label: '“What ship is coming?”' },
      { id: 'back', label: '“I’ll look around.”' },
    ],
  },
  ask_ship: {
    speaker: 'Elias, the keeper',
    text: '“The Mary Anning’s sister ship, the Gull Wing, carrying fourteen souls. Same route, same rocks. If the light stays dark, she’ll follow her sister down. So no pressure.”',
    choices: [
      { id: 'ask_code', label: '“Where did you hide the code?”' },
      { id: 'ask_lamp', label: '“Why is the lamp dry?”' },
      { id: 'back', label: '“I’ll look around.”' },
    ],
  },
  back: {
    speaker: 'Elias, the keeper',
    text: '“Logbook, tide table, lens plate. Three numbers, in that order. And oil before dial — don’t forget the oil.”',
    choices: [
      { id: 'ask_code', label: '“Where did you hide the code?”' },
      { id: 'ask_lamp', label: '“Why is the lamp dry?”' },
      { id: 'ask_ship', label: '“What ship is coming?”' },
    ],
  },
  wrong_code: {
    speaker: 'Elias, the keeper',
    text: '“No — the lamp shudders and dims. That wasn’t it. Read the clues again, properly this time. The light can only take so many wrong turns.”',
    choices: [
      { id: 'back', label: '“I’ll read them again.”' },
    ],
  },
  oiled: {
    speaker: 'Elias, the keeper',
    text: '“There she drinks. Now the dial will mean something. Three wheels, three numbers — logbook, tide, lens, in that order.”',
    choices: [
      { id: 'back', label: '“Got it.”' },
    ],
  },
  unlocked: {
    speaker: 'Elias, the keeper',
    text: '“The logbook! I’d forgotten the drawer key was in your kit all along. Read it well — the storm is in there.”',
    choices: [
      { id: 'back', label: '“I’ll read it.”' },
    ],
  },
};

export const ENDINGS = {
  perfect: {
    grade: 'The Perfect Beam',
    title: 'First try. Every clue found.',
    text: 'The lamp catches on the first turn of the dial and the beam sweeps out over the black water, steady and gold. On the horizon, the Gull Wing answers with three long blasts of her horn — and one short. Elias claps you on the shoulder. “You read it like a keeper.”',
    score: 'Deduction complete: 3 of 3 clues, 0 wrong turns.',
  },
  flickering: {
    grade: 'A Flickering Light',
    title: 'The light is lit — but it cost some of its strength.',
    text: 'The lamp catches at last and the beam goes out, thinner than it should be, flickering at the edges. The Gull Wing finds the channel anyway, slow and careful. Elias nods. “Lit is lit. Next time, read the clues before the dial, not after.”',
    score: 'The light is lit, but the lamp was dimmed by wrong turns.',
  },
  darkness: {
    grade: 'Darkness',
    title: 'The lamp dies.',
    text: 'Three wrong turns. The lamp gives a last shudder and goes out for good, and the room falls to the sound of the sea. Somewhere out there, the Gull Wing turns away from the rocks — or doesn’t. Elias says nothing at all. The night keeps what it takes.',
    score: 'The combination was never found in time.',
  },
};

export const ITEMS = {
  key: {
    id: 'key',
    name: 'Brass Key',
    desc: 'A small brass key, warm from your pocket.',
    useOn: { logbook: 'unlocked' },
  },
  kerosene: {
    id: 'kerosene',
    name: 'Kerosene',
    desc: 'A can of kerosene, sloshing half full.',
    useOn: { lamp: 'oiled' },
  },
};
