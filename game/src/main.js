// The Keeper's Light — wiring. The scene is one canvas; everything the
// player clicks is a real HTML button laid over it (hotspots, dialogue
// choices, dial wheels, inventory), so the text stays crisp and the game
// works with keyboard as well as mouse. The state machine in state.js owns
// every rule; this file only shows it and plays sounds for it.
import { CLUES, DIALOGUE, ENDINGS, GAME_SUBTITLE, GAME_TITLE, HOTSPOTS, ITEMS } from './config.js';
import { drawScene, VIEW_H, VIEW_W } from './render.js';
import { isMuted, sfx, startAmbience, toggleMute } from './audio.js';
import { makeInput } from './input.js';
import { stageShot } from './shots.js';
import {
  chooseDialogue, closePanel, cluesCount, newGame, openHotspot,
  restart, selectItem, setDial, startGame, tryLight, useSelectedOn,
} from './state.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const ctx = canvas.getContext('2d');

let state = newGame();
let shotMode = null;
let shotCaption = '';
let dialWheel = 0;
let toastTimer = 0;

const params = new URLSearchParams(location.search);
if (params.get('shot')) {
  shotMode = params.get('shot');
  document.body.classList.add('shot'); // freezes CSS animations for screenshots
  shotCaption = stageShot(shotMode, state);
  if (shotMode !== 'start') state.screen = state.screen === 'title' ? 'playing' : state.screen;
}

// --- Hotspot buttons, laid over the canvas at the config positions. ---
const hotspotEls = {};
for (const [id, h] of Object.entries(HOTSPOTS)) {
  const b = document.createElement('button');
  b.className = 'hotspot';
  b.style.left = `${(h.x / VIEW_W) * 100}%`;
  b.style.top = `${(h.y / VIEW_H) * 100}%`;
  b.style.width = `${(h.r * 2 / VIEW_W) * 100}%`;
  b.style.height = `${(h.r * 2 / VIEW_H) * 100}%`;
  b.title = h.hint;
  b.setAttribute('aria-label', h.label);
  b.addEventListener('click', () => onHotspot(id));
  $('hotspots').appendChild(b);
  hotspotEls[id] = b;
}

function toast(text) {
  if (shotMode) return; // screenshots stay clean
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function playEvents(events) {
  for (const ev of events) {
    if (ev.type === 'clue') sfx.page();
    else if (ev.type === 'unlock') { sfx.unlock(); toast(ev.text); }
    else if (ev.type === 'oil') { sfx.pour(); toast(ev.text); }
    else if (ev.type === 'locked') { sfx.click(); toast(ev.text); }
    else if (ev.type === 'dry') { sfx.click(); toast(ev.text); }
    else if (ev.type === 'error') { sfx.click(); toast(ev.text); }
    else if (ev.type === 'select') sfx.select();
    else if (ev.type === 'dial') sfx.dial();
    else if (ev.type === 'dial-turn') sfx.dial();
    else if (ev.type === 'wrong') { sfx.wrong(); toast('Wrong — the lamp dims a notch.'); }
    else if (ev.type === 'lit') sfx.lit();
    else if (ev.type === 'dark') sfx.dark();
    else if (ev.type === 'dialogue') sfx.click();
  }
}

function onHotspot(id) {
  if (state.screen !== 'playing') return;
  if (state.selectedItem) {
    playEvents(useSelectedOn(state, id));
  } else {
    playEvents(openHotspot(state, id));
  }
  sync();
}

function onChoice(choiceId) {
  playEvents(chooseDialogue(state, choiceId));
  sync();
}

function onDial(wheel, delta) {
  dialWheel = wheel;
  playEvents(setDial(state, wheel, state.dial[wheel] + delta));
  sync();
}

function onLight() {
  playEvents(tryLight(state));
  sync();
}

function onRestart() {
  state = restart(state);
  sync();
}

// --- Inventory bar. ---
const itemEls = {};
for (const [id, item] of Object.entries(ITEMS)) {
  const b = document.createElement('button');
  b.className = 'item';
  b.innerHTML = `<span class="item-icon">${id === 'key' ? '🗝' : '🛢'}</span><span class="item-name">${item.name}</span>`;
  b.title = item.desc;
  b.addEventListener('click', () => {
    playEvents(selectItem(state, id));
    sync();
  });
  $('inventory-items').appendChild(b);
  itemEls[id] = b;
}

// --- Dial wheels. ---
for (let w = 0; w < 3; w += 1) {
  const col = document.createElement('div');
  col.className = 'wheel';
  col.innerHTML = `<button class="wheel-btn" data-w="${w}" data-d="1" aria-label="wheel ${w + 1} up">▲</button><span class="wheel-digit" id="digit-${w}">0</span><button class="wheel-btn" data-w="${w}" data-d="-1" aria-label="wheel ${w + 1} down">▼</button>`;
  col.querySelectorAll('.wheel-btn').forEach((btn) => {
    btn.addEventListener('click', () => onDial(Number(btn.dataset.w), Number(btn.dataset.d)));
  });
  $('wheels').appendChild(col);
}
$('light-btn').addEventListener('click', onLight);
$('dial-close').addEventListener('click', () => { playEvents(closePanel(state)); sync(); });
$('clue-close').addEventListener('click', () => { playEvents(closePanel(state)); sync(); });
$('begin-btn').addEventListener('click', () => {
  startAmbience();
  playEvents(startGame(state));
  sync();
});
$('restart-btn').addEventListener('click', onRestart);
$('mute-btn').addEventListener('click', () => {
  toggleMute();
  $('mute-btn').textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
});
$('title-mute').addEventListener('click', () => {
  toggleMute();
  $('title-mute').textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
});

makeInput({
  escape: () => { if (state.panel || state.screen === 'dial') { playEvents(closePanel(state)); sync(); } },
  enter: () => { if (state.screen === 'dial') onLight(); },
  hotspot: (id) => onHotspot(id),
  dialStep: (d) => { if (state.screen === 'dial') onDial(dialWheel, d); },
  dialWheel: (d) => { if (state.screen === 'dial') { dialWheel = (dialWheel + d + 3) % 3; sync(); } },
  mute: () => $('mute-btn').click(),
  cycleItem: () => {
    const ids = Object.keys(ITEMS).filter((id) => state.inventory[id]);
    if (ids.length === 0) return;
    const next = ids[(ids.indexOf(state.selectedItem) + 1) % ids.length];
    playEvents(selectItem(state, next));
    sync();
  },
});

/** Paint every DOM overlay from the state. Called after every action. */
function sync() {
  const playing = state.screen === 'playing';
  const inDial = state.screen === 'dial';
  const ended = state.screen === 'ending';

  $('title-screen').classList.toggle('hidden', state.screen !== 'title');
  $('hotspots').classList.toggle('hidden', !playing);
  $('inventory').classList.toggle('hidden', state.screen === 'title' && !shotMode);
  $('lamp-meter').classList.toggle('hidden', state.screen === 'title' && !shotMode);
  $('mute-btn').classList.toggle('hidden', state.screen === 'title' && !shotMode);

  // Lamp meter: three notches, filled while the lamp still holds them.
  $('lamp-meter').innerHTML = `<span class="meter-label">LAMP</span>` +
    [0, 1, 2].map((i) => `<span class="notch ${i < state.lampNotches ? 'on' : 'off'}">●</span>`).join('') +
    `<span class="meter-clues">${cluesCount(state)}/3 clues</span>`;

  // Inventory: used items fade out, the selected one lifts.
  for (const [id, el] of Object.entries(itemEls)) {
    el.classList.toggle('gone', !state.inventory[id]);
    el.classList.toggle('selected', state.selectedItem === id);
  }

  // Dialogue box.
  const dlg = $('dialogue');
  if (state.panel && state.panel.kind === 'dialogue') {
    const d = DIALOGUE[state.panel.id];
    dlg.classList.remove('hidden');
    $('dialogue-speaker').textContent = d.speaker;
    $('dialogue-text').textContent = d.text;
    const choices = $('dialogue-choices');
    choices.innerHTML = '';
    for (const c of d.choices) {
      const b = document.createElement('button');
      b.className = 'choice';
      b.textContent = c.label;
      b.addEventListener('click', () => onChoice(c.id));
      choices.appendChild(b);
    }
  } else {
    dlg.classList.add('hidden');
  }

  // Clue panel.
  const clue = $('clue');
  if (state.panel && state.panel.kind === 'clue') {
    const c = CLUES[state.panel.id];
    clue.classList.remove('hidden');
    $('clue-title').textContent = c.title;
    $('clue-lines').innerHTML = c.lines.map((l) => `<p>${l}</p>`).join('');
    $('clue-deduction').textContent = `✦ ${c.deduction}`;
  } else {
    clue.classList.add('hidden');
  }

  // Dial panel.
  const dial = $('dial');
  dial.classList.toggle('hidden', !inDial);
  if (inDial) {
    for (let w = 0; w < 3; w += 1) {
      $(`digit-${w}`).textContent = state.dial[w];
      document.querySelectorAll(`.wheel`)[w].classList.toggle('active', dialWheel === w);
    }
    $('dial-note').textContent = state.lampOiled
      ? 'Three wheels, three numbers — logbook, tide, lens, in that order.'
      : 'The lamp is dry.';
  }

  // Ending screen.
  const end = $('ending');
  if (ended) {
    const e = ENDINGS[state.ending];
    end.classList.remove('hidden');
    $('ending-grade').textContent = e.grade;
    $('ending-title').textContent = e.title;
    $('ending-text').textContent = e.text;
    $('ending-score').textContent = e.score;
    $('ending-log').innerHTML = state.log.map((l) => `<li>${l}</li>`).join('');
  } else {
    end.classList.add('hidden');
  }

  // Shot caption for screenshot scenes: hidden while a panel covers it.
  $('shot-caption').textContent = shotMode ? shotCaption : '';
  $('shot-caption').classList.toggle('hidden', !shotMode || !!state.panel || state.screen === 'dial');
}

// --- The render loop. In shot mode the clock is frozen so the frame is stable.
let startTime = performance.now();
function frame(now) {
  const t = shotMode ? 4000 : now - startTime;
  drawScene(ctx, state, t);
  requestAnimationFrame(frame);
}

$('game-title').textContent = GAME_TITLE;
$('game-subtitle').textContent = GAME_SUBTITLE;
sync();
requestAnimationFrame(frame);

// Exposed for headless verification: the test driver reads state and clicks.
window.__game = {
  get state() { return state; },
  clickHotspot: onHotspot,
  select: (id) => { playEvents(selectItem(state, id)); sync(); },
  useOn: (id) => { playEvents(useSelectedOn(state, id)); sync(); },
  light: onLight,
};
