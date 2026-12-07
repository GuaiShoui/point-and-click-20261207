// The Keeper's Light — the screenshot scenes behind ?shot=start|play|
// puzzle|end. Each one drives the real state machine forward (the same
// clicks a player makes), so the frame is what real play looks like, and
// the same scene always gives the same frame.
import { chooseDialogue, closePanel, openHotspot, selectItem, setDial, startGame, tryLight, useSelectedOn } from './state.js';

/**
 * Put `state` into the named scene and freeze it there for the screenshot.
 * Returns the scene's caption (used by main.js for the shot's title card).
 */
export function stageShot(name, state) {
  if (name === 'play') {
    startGame(state);
    chooseDialogue(state, 'ask_code');
    closePanel(state);
    selectItem(state, 'key');
    useSelectedOn(state, 'logbook');
    openHotspot(state, 'logbook');
    return 'The logbook, unlocked — three long bells, then one short.';
  }
  if (name === 'puzzle') {
    startGame(state);
    closePanel(state);
    selectItem(state, 'key');
    useSelectedOn(state, 'logbook');
    openHotspot(state, 'logbook');
    closePanel(state);
    openHotspot(state, 'tide');
    closePanel(state);
    openHotspot(state, 'lens');
    closePanel(state);
    selectItem(state, 'kerosene');
    useSelectedOn(state, 'lamp');
    closePanel(state);
    openHotspot(state, 'lamp');
    setDial(state, 0, 4);
    setDial(state, 1, 2);
    setDial(state, 2, 7);
    return 'All three clues found. The dial reads 4 — 2 — 7.';
  }
  if (name === 'end') {
    startGame(state);
    closePanel(state);
    selectItem(state, 'key');
    useSelectedOn(state, 'logbook');
    openHotspot(state, 'logbook');
    closePanel(state);
    openHotspot(state, 'tide');
    closePanel(state);
    openHotspot(state, 'lens');
    closePanel(state);
    selectItem(state, 'kerosene');
    useSelectedOn(state, 'lamp');
    closePanel(state);
    openHotspot(state, 'lamp');
    setDial(state, 0, 4);
    setDial(state, 1, 2);
    setDial(state, 2, 7);
    tryLight(state);
    return 'First try, every clue found — the perfect beam.';
  }
  return 'A lighthouse gone dark, and a ship due before dawn.';
}
