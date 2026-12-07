// The Keeper's Light — the game's state machine. Pure logic, no DOM, no
// canvas: main.js wires it to the screen, and node can run it directly to
// test every path (see test-state.mjs at the repo root).
import { CLUES, CODE, DIALOGUE, HOTSPOTS, ITEMS, MAX_WRONG } from './config.js';

export const SCREENS = ['title', 'playing', 'dial', 'ending'];

/** A fresh game. */
export function newGame() {
  return {
    screen: 'title',
    // Which clues the player has actually read (not just opened).
    cluesFound: { logbook: false, tide: false, lens: false },
    logbookLocked: true,
    lampOiled: false,
    // The lamp's strength: 3 notches. A wrong code costs one.
    lampNotches: 3,
    wrongAttempts: 0,
    dial: [0, 0, 0],
    selectedItem: null, // 'key' | 'kerosene' | null
    inventory: { key: true, kerosene: true },
    // What is open on top of the scene: null | {kind:'clue', id} | {kind:'dialogue', id}
    panel: null,
    dialogueId: 'start',
    ending: null, // 'perfect' | 'flickering' | 'darkness' | null
    // A plain-language log of what happened, shown on the ending screen.
    log: [],
  };
}

export function cluesCount(s) {
  return Object.values(s.cluesFound).filter(Boolean).length;
}

function note(s, text) {
  s.log.push(text);
  return { type: 'note', text };
}

/** Leave the title screen and start playing. */
export function startGame(s) {
  s.screen = 'playing';
  s.panel = { kind: 'dialogue', id: 'start' };
  s.dialogueId = 'start';
  return [{ type: 'dialogue', id: 'start' }];
}

/** Pick up (or put down) an inventory item. */
export function selectItem(s, id) {
  if (!s.inventory[id]) return [{ type: 'error', text: 'You no longer have that.' }];
  s.selectedItem = s.selectedItem === id ? null : id;
  return [{ type: 'select', item: s.selectedItem }];
}

/**
 * Use the selected item on a hotspot. Returns events for main.js to play.
 * Using the wrong item on a hotspot is a gentle nudge, never a punishment:
 * only a wrong code on the dial dims the lamp.
 */
export function useSelectedOn(s, targetId) {
  const item = s.selectedItem;
  if (!item) return [{ type: 'error', text: 'Select an item from your kit first.' }];
  const def = ITEMS[item];
  const outcome = def.useOn[targetId];
  if (!outcome) {
    return [{ type: 'error', text: `The ${def.name.toLowerCase()} doesn’t help with the ${HOTSPOTS[targetId].label.toLowerCase()}.` }];
  }
  if (outcome === 'unlocked') {
    s.logbookLocked = false;
    s.inventory.key = false; // the key stays in the drawer lock
    s.selectedItem = null;
    s.panel = { kind: 'dialogue', id: 'unlocked' };
    s.dialogueId = 'unlocked';
    note(s, 'Unlocked the logbook drawer with the brass key.');
    return [{ type: 'unlock', text: 'The drawer clicks open.' }];
  }
  if (outcome === 'oiled') {
    s.lampOiled = true;
    s.inventory.kerosene = false; // the can is empty now
    s.selectedItem = null;
    s.panel = { kind: 'dialogue', id: 'oiled' };
    s.dialogueId = 'oiled';
    note(s, 'Poured kerosene into the lamp.');
    return [{ type: 'oil', text: 'The lamp drinks the kerosene.' }];
  }
  return [{ type: 'error', text: 'Nothing happens.' }];
}

/** Open a hotspot. The logbook stays shut while its drawer is locked. */
export function openHotspot(s, id) {
  if (s.screen !== 'playing') return [];
  if (id === 'logbook' && s.logbookLocked) {
    s.panel = { kind: 'dialogue', id: 'start' };
    return [{ type: 'locked', text: 'Locked. The drawer needs a small brass key.' }];
  }
  if (id === 'lamp') {
    if (!s.lampOiled) {
      s.panel = { kind: 'dialogue', id: 'ask_lamp' };
      s.dialogueId = 'ask_lamp';
      return [{ type: 'dry', text: 'The lamp is dry. It needs oil before the dial means anything.' }];
    }
    s.screen = 'dial';
    s.panel = null;
    return [{ type: 'dial', text: 'The brass dial: three wheels, three numbers.' }];
  }
  const clue = CLUES[id];
  if (!clue) return [];
  s.cluesFound[id] = true;
  s.panel = { kind: 'clue', id };
  note(s, `Read the ${HOTSPOTS[id].label.toLowerCase()}: ${clue.deduction}`);
  return [{ type: 'clue', id, text: clue.deduction }];
}

/** Close whatever panel is open and return to the scene. */
export function closePanel(s) {
  s.panel = null;
  if (s.screen === 'dial') s.screen = 'playing';
  return [{ type: 'close' }];
}

/** Answer a dialogue choice. */
export function chooseDialogue(s, choiceId) {
  const next = DIALOGUE[choiceId] ? choiceId : 'back';
  s.dialogueId = next;
  s.panel = { kind: 'dialogue', id: next };
  return [{ type: 'dialogue', id: next }];
}

/** Turn one dial wheel. Wheels wrap 0–9. */
export function setDial(s, wheel, value) {
  if (s.screen !== 'dial') return [];
  s.dial[wheel] = ((value % 10) + 10) % 10;
  return [{ type: 'dial-turn', wheel, value: s.dial[wheel] }];
}

/**
 * Try the code. A right code lights the lamp: perfect when every clue was
 * found and no wrong turn was made, flickering otherwise. A wrong code dims
 * the lamp one notch; the third wrong turn kills it.
 */
export function tryLight(s) {
  if (s.screen !== 'dial') return [];
  const right = s.dial[0] === CODE[0] && s.dial[1] === CODE[1] && s.dial[2] === CODE[2];
  if (right) {
    s.ending = s.wrongAttempts === 0 && cluesCount(s) === 3 ? 'perfect' : 'flickering';
    s.screen = 'ending';
    s.panel = null;
    note(s, `Lit the lamp with ${s.dial.join('')}. Ending: ${s.ending}.`);
    return [{ type: 'lit', ending: s.ending }];
  }
  s.wrongAttempts += 1;
  s.lampNotches = Math.max(0, 3 - s.wrongAttempts);
  if (s.wrongAttempts >= MAX_WRONG) {
    s.ending = 'darkness';
    s.screen = 'ending';
    s.panel = null;
    note(s, `Three wrong turns (${s.dial.join('')}). The lamp died.`);
    return [{ type: 'dark', ending: 'darkness' }];
  }
  s.screen = 'playing';
  s.panel = { kind: 'dialogue', id: 'wrong_code' };
  s.dialogueId = 'wrong_code';
  note(s, `Wrong code ${s.dial.join('')} — the lamp dimmed to ${s.lampNotches} notch${s.lampNotches === 1 ? '' : 'es'}.`);
  return [{ type: 'wrong', notches: s.lampNotches }];
}

/** Start over after an ending, keeping nothing but the lesson. */
export function restart(s) {
  const fresh = newGame();
  fresh.screen = 'playing';
  fresh.panel = { kind: 'dialogue', id: 'start' };
  fresh.dialogueId = 'start';
  return fresh;
}
