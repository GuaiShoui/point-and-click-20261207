// The Keeper's Light — mouse and keyboard input. The canvas scene is
// painted, but the hotspots are real HTML buttons laid over it (see main.js),
// so this module only handles the keyboard: number keys jump to a hotspot,
// arrows turn the dial, Enter lights the lamp, Esc closes a panel.
import { HOTSPOTS } from './config.js';

export function makeInput(handlers) {
  const keys = new Set();
  const onKey = (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === 'escape') handlers.escape();
    else if (k === 'enter') handlers.enter();
    else if (k === ' ') { e.preventDefault(); handlers.enter(); }
    else if (['1', '2', '3', '4'].includes(k)) {
      const ids = ['logbook', 'tide', 'lens', 'lamp'];
      handlers.hotspot(ids[Number(k) - 1]);
    } else if (k === 'arrowup' || k === 'arrowdown') {
      handlers.dialStep(k === 'arrowup' ? 1 : -1);
    } else if (k === 'arrowleft' || k === 'arrowright') {
      handlers.dialWheel(k === 'arrowright' ? 1 : -1);
    } else if (k === 'm') handlers.mute();
    else if (k === 'i') handlers.cycleItem();
  };
  window.addEventListener('keydown', onKey);
  return {
    keys,
    dispose() { window.removeEventListener('keydown', onKey); },
  };
}

export function hotspotLabel(id, index) {
  return `${index + 1} · ${HOTSPOTS[id].label}`;
}
