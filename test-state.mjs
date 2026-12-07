// Node test for the state machine: run with `node test-state.mjs`.
// Every path a player can take — all three endings — is exercised here.
import assert from 'node:assert/strict';
import {
  chooseDialogue, closePanel, cluesCount, newGame, openHotspot,
  restart, selectItem, setDial, startGame, tryLight, useSelectedOn,
} from './game/src/state.js';

let n = 0;
function check(name, fn) {
  n += 1;
  fn();
  console.log(`ok ${n} - ${name}`);
}

// --- The perfect path: key -> logbook, tide, lens, oil, code 4-2-7 first try.
{
  const s = newGame();
  startGame(s);
  assert.equal(s.screen, 'playing');
  // Logbook is locked until the key is used on it.
  let ev = openHotspot(s, 'logbook');
  assert.equal(ev[0].type, 'locked');
  assert.equal(s.cluesFound.logbook, false);
  // Wrong item on the logbook is only a nudge.
  selectItem(s, 'kerosene');
  ev = useSelectedOn(s, 'logbook');
  assert.equal(ev[0].type, 'error');
  assert.equal(s.logbookLocked, true);
  // Right item unlocks it.
  selectItem(s, 'key');
  ev = useSelectedOn(s, 'logbook');
  assert.equal(ev[0].type, 'unlock');
  assert.equal(s.logbookLocked, false);
  assert.equal(s.inventory.key, false);
  openHotspot(s, 'logbook');
  assert.equal(s.cluesFound.logbook, true);
  assert.equal(s.panel.kind, 'clue');
  closePanel(s);
  openHotspot(s, 'tide');
  assert.equal(s.cluesFound.tide, true);
  closePanel(s);
  openHotspot(s, 'lens');
  assert.equal(s.cluesFound.lens, true);
  assert.equal(cluesCount(s), 3);
  closePanel(s);
  // The dial refuses a dry lamp.
  ev = openHotspot(s, 'lamp');
  assert.equal(ev[0].type, 'dry');
  assert.equal(s.screen, 'playing');
  // Oil it, then the dial opens.
  selectItem(s, 'kerosene');
  ev = useSelectedOn(s, 'lamp');
  assert.equal(ev[0].type, 'oil');
  assert.equal(s.lampOiled, true);
  ev = openHotspot(s, 'lamp');
  assert.equal(ev[0].type, 'dial');
  assert.equal(s.screen, 'dial');
  setDial(s, 0, 4);
  setDial(s, 1, 2);
  setDial(s, 2, 7);
  ev = tryLight(s);
  assert.equal(ev[0].type, 'lit');
  assert.equal(s.ending, 'perfect');
  assert.equal(s.screen, 'ending');
  check('perfect ending: all clues, first try', () => {});
}

// --- The flickering path: one wrong code, then the right one.
{
  const s = newGame();
  startGame(s);
  selectItem(s, 'key');
  useSelectedOn(s, 'logbook');
  openHotspot(s, 'logbook');
  closePanel(s);
  selectItem(s, 'kerosene');
  useSelectedOn(s, 'lamp');
  openHotspot(s, 'lamp');
  setDial(s, 0, 4);
  setDial(s, 1, 2);
  setDial(s, 2, 6); // wrong last digit
  let ev = tryLight(s);
  assert.equal(ev[0].type, 'wrong');
  assert.equal(s.lampNotches, 2);
  assert.equal(s.wrongAttempts, 1);
  assert.equal(s.screen, 'playing');
  openHotspot(s, 'lamp');
  setDial(s, 2, 7);
  ev = tryLight(s);
  assert.equal(ev[0].type, 'lit');
  assert.equal(s.ending, 'flickering');
  check('flickering ending: one wrong turn, then lit', () => {});
}

// --- The dark path: three wrong codes kill the lamp.
{
  const s = newGame();
  startGame(s);
  selectItem(s, 'kerosene');
  useSelectedOn(s, 'lamp');
  for (let i = 0; i < 3; i += 1) {
    openHotspot(s, 'lamp');
    setDial(s, 0, 0);
    setDial(s, 1, 0);
    setDial(s, 2, i);
    const ev = tryLight(s);
    if (i < 2) {
      assert.equal(ev[0].type, 'wrong');
      assert.equal(s.lampNotches, 2 - i);
    } else {
      assert.equal(ev[0].type, 'dark');
      assert.equal(s.ending, 'darkness');
      assert.equal(s.lampNotches, 0);
      assert.equal(s.screen, 'ending');
    }
  }
  // Restart brings a fresh game.
  const s2 = restart(s);
  assert.equal(s2.screen, 'playing');
  assert.equal(s2.lampNotches, 3);
  assert.equal(s2.ending, null);
  check('darkness ending: three wrong turns, then restart', () => {});
}

// --- Dial wheels wrap, and dialogue choices move the conversation.
{
  const s = newGame();
  startGame(s);
  chooseDialogue(s, 'ask_code');
  assert.equal(s.dialogueId, 'ask_code');
  chooseDialogue(s, 'ask_ship');
  assert.equal(s.dialogueId, 'ask_ship');
  selectItem(s, 'kerosene');
  useSelectedOn(s, 'lamp');
  openHotspot(s, 'lamp');
  setDial(s, 0, 9);
  setDial(s, 0, 10);
  assert.equal(s.dial[0], 0); // wraps 9 -> 0
  setDial(s, 1, -1);
  assert.equal(s.dial[1], 9); // wraps below 0
  check('dial wheels wrap and dialogue moves', () => {});
}

console.log(`all ${n} state tests passed`);
