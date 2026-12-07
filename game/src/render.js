// The Keeper's Light — the painted scene. Everything is drawn in code on
// one canvas: a dusk lamp room, the great lens, the keeper Elias, the desk
// and the tide chart. The hand-drawn feel comes from slightly wobbly strokes
// (a seeded wobble, so a screenshot is always the same picture) and a paper
// grain of faint dots. No image files, no network.
import { HOTSPOTS } from './config.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// A tiny seeded generator: the same seed always draws the same wobble, so
// screenshots are byte-deterministic across runs.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const grain = (() => {
  const rng = makeRng(1897);
  const dots = [];
  for (let i = 0; i < 900; i += 1) {
    dots.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, r: 0.5 + rng() * 1.1, a: 0.03 + rng() * 0.05 });
  }
  return dots;
})();

/** A line that wobbles a little, like a hand-drawn stroke. */
function wobbly(ctx, pts, rng) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) {
    const [x, y] = pts[i];
    const mx = (pts[i - 1][0] + x) / 2 + (rng() - 0.5) * 5;
    const my = (pts[i - 1][1] + y) / 2 + (rng() - 0.5) * 5;
    ctx.quadraticCurveTo(mx, my, x, y);
  }
  ctx.stroke();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function fillEllipse(ctx, x, y, rx, ry, color) {
  ellipse(ctx, x, y, rx, ry);
  ctx.fillStyle = color;
  ctx.fill();
}

/** How bright the lamp burns: 0 (dead) to 1 (full). */
export function lampBrightness(state) {
  if (state.screen === 'ending' && state.ending === 'darkness') return 0;
  if (state.screen === 'ending') return 1;
  return state.lampNotches / 3;
}

export function drawScene(ctx, state, timeMs) {
  const t = timeMs / 1000;
  const rng = makeRng(42);
  const bright = lampBrightness(state);
  const lit = state.screen === 'ending' && state.ending !== 'darkness';

  // --- Dusk sky through the round windows, and the sea beyond.
  const sky = ctx.createLinearGradient(0, 0, 0, 460);
  sky.addColorStop(0, '#1d2340');
  sky.addColorStop(0.55, '#4a3a63');
  sky.addColorStop(1, '#c96f3f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, 460);

  // Stars, fading in as the eye moves up.
  ctx.fillStyle = '#f5edd8';
  for (let i = 0; i < 40; i += 1) {
    const sx = (i * 317) % VIEW_W;
    const sy = (i * 173) % 200 + 10;
    const tw = 0.35 + 0.3 * Math.sin(t * 1.3 + i);
    ctx.globalAlpha = Math.max(0.1, tw);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Moon.
  fillEllipse(ctx, 1080, 110, 34, 34, '#f2e8c8');
  fillEllipse(ctx, 1068, 102, 8, 8, '#d9cba0');
  fillEllipse(ctx, 1092, 122, 5, 5, '#d9cba0');

  // Sea: dark bands with a shimmering path under the moon.
  ctx.fillStyle = '#232c4a';
  ctx.fillRect(0, 330, VIEW_W, 130);
  ctx.strokeStyle = 'rgba(242, 232, 200, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const y = 350 + row * 22;
    ctx.beginPath();
    for (let x = 980; x < 1180; x += 14) {
      const yy = y + Math.sin(t * 1.6 + x * 0.05 + row) * 3;
      if (x === 980) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // A ship on the horizon, waiting on the light.
  ctx.strokeStyle = '#141824';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(180, 380); ctx.lineTo(260, 380); ctx.lineTo(250, 398); ctx.lineTo(190, 398); ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(220, 380); ctx.lineTo(220, 348);
  ctx.moveTo(220, 348); ctx.lineTo(248, 372);
  ctx.stroke();

  // --- Stone walls and wooden floor of the lamp room.
  ctx.fillStyle = '#6d5b4a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#7d6a58';
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      const ox = (row % 2) * 70;
      ctx.strokeStyle = 'rgba(40, 28, 18, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(col * 140 + ox - 70, row * 52, 140, 52);
    }
  }
  // Round windows cut into the wall: sky shows through them.
  const windows = [[180, 190, 120], [640, 150, 150], [1100, 190, 120]];
  for (const [wx, wy, wr] of windows) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createLinearGradient(0, wy - wr, 0, wy + wr);
    g.addColorStop(0, '#1d2340');
    g.addColorStop(0.6, '#4a3a63');
    g.addColorStop(1, '#c96f3f');
    ctx.fillStyle = g;
    ctx.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
    ctx.fillStyle = '#232c4a';
    ctx.fillRect(wx - wr, wy + wr * 0.35, wr * 2, wr * 0.65);
    ctx.restore();
    ctx.strokeStyle = '#3a2c20';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(wx - wr, wy); ctx.lineTo(wx + wr, wy);
    ctx.moveTo(wx, wy - wr); ctx.lineTo(wx, wy + wr);
    ctx.stroke();
  }
  // Floor.
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(0, 620, VIEW_W, 180);
  ctx.strokeStyle = 'rgba(20, 12, 6, 0.5)';
  ctx.lineWidth = 2;
  for (let y = 650; y < 800; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }

  // --- Desk (left) with the logbook.
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(140, 560, 220, 26);
  ctx.fillRect(156, 586, 14, 60);
  ctx.fillRect(330, 586, 14, 60);
  ctx.fillStyle = '#6d4a2c';
  ctx.fillRect(150, 540, 200, 20);
  // The logbook: a worn leather book, its drawer shut with a brass lock.
  ctx.save();
  ctx.translate(236, 528);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#7a2e22';
  ctx.fillRect(-52, -16, 104, 32);
  ctx.fillStyle = '#e8d9b0';
  ctx.fillRect(-46, -12, 92, 24);
  ctx.strokeStyle = '#3a1c12';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath(); ctx.moveTo(-40, i * 5); ctx.lineTo(40, i * 5); ctx.stroke();
  }
  ctx.restore();
  fillEllipse(ctx, 250, 556, 9, 9, '#d9a441');
  ctx.fillStyle = '#8a6a1c';
  ctx.fillRect(247, 556, 6, 6);
  // A quill and an ink pot beside it.
  ctx.strokeStyle = '#e8e0c8';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(300, 540); ctx.quadraticCurveTo(318, 516, 336, 522); ctx.stroke();
  fillEllipse(ctx, 320, 548, 10, 8, '#1c1c28');

  // --- Tide table chart (right wall).
  ctx.save();
  ctx.translate(1012, 268);
  ctx.rotate(0.02);
  ctx.fillStyle = '#efe6c8';
  ctx.fillRect(-58, -72, 116, 144);
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 3;
  ctx.strokeRect(-58, -72, 116, 144);
  ctx.fillStyle = '#2c2c3a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDE TABLE', 0, -48);
  ctx.font = '12px Georgia, serif';
  ctx.fillText('High water 02:30', 0, -22);
  ctx.fillText('4.7 metres', 0, -4);
  ctx.fillText('Low water 20:30', 0, 16);
  ctx.strokeStyle = '#3a6a8a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -44; x <= 44; x += 4) {
    const y = 44 + Math.sin(x * 0.12) * 12;
    if (x === -44) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();

  // --- The great Fresnel lens on its pedestal (centre).
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(580, 560, 120, 70);
  ctx.fillStyle = '#54402c';
  ctx.fillRect(566, 548, 148, 16);
  // Pedestal rings.
  ctx.strokeStyle = '#2c2016';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(580, 590); ctx.lineTo(700, 590); ctx.stroke();
  // The lamp housing and the glass lens.
  const glow = 0.25 + 0.75 * bright;
  const pulse = lit ? 0.9 + 0.1 * Math.sin(t * 2.2) : 1;
  const grad = ctx.createRadialGradient(640, 400, 20, 640, 400, 260 * glow * pulse);
  grad.addColorStop(0, `rgba(255, 196, 90, ${0.55 * glow})`);
  grad.addColorStop(1, 'rgba(255, 196, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(340, 100, 600, 600);
  // Lens glass: concentric prism rings, hand-drawn wobble.
  for (let ring = 0; ring < 7; ring += 1) {
    const rr = 34 + ring * 15;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.3) {
      const wob = Math.sin(a * 5 + ring) * 2;
      const x = 640 + Math.cos(a) * (rr + wob);
      const y = 400 + Math.sin(a) * (rr * 0.92 + wob);
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(190, 220, 235, ${0.5 + ring * 0.05})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // The lamp flame inside: bright when lit, a cold wick when dark.
  if (bright > 0.05) {
    const fh = 26 * bright;
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath();
    ctx.moveTo(640, 400 - fh);
    ctx.quadraticCurveTo(640 + 14, 400, 640, 400 + 10);
    ctx.quadraticCurveTo(640 - 14, 400, 640, 400 - fh);
    ctx.fill();
    fillEllipse(ctx, 640, 400, 10, 7, '#fff2c0');
  } else {
    ctx.strokeStyle = '#3a3a44';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(640, 388); ctx.lineTo(640, 412); ctx.stroke();
  }
  // Brass dial housing under the lens.
  ctx.fillStyle = '#8a6a1c';
  ctx.fillRect(596, 470, 88, 34);
  ctx.fillStyle = '#d9a441';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.dial[0]} ${state.dial[1]} ${state.dial[2]}`, 640, 494);

  // --- Elias, the keeper (right of the lens).
  drawKeeper(ctx, 830, 640, t, rng);

  // --- Hotspot glints: small golden sparks where the player can click.
  if (state.screen === 'playing') {
    for (const id of ['logbook', 'tide', 'lens', 'lamp']) {
      const h = HOTSPOTS[id];
      const a = 0.45 + 0.35 * Math.sin(t * 2 + h.x);
      ctx.strokeStyle = `rgba(255, 210, 110, ${a})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.r * 0.42 + Math.sin(t * 2) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 210, 110, ${a})`;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Dusk settles over everything; the lamp pushes it back.
  ctx.fillStyle = `rgba(16, 18, 44, ${0.28 * (1 - bright * 0.7)})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Paper grain.
  for (const d of grain) {
    ctx.fillStyle = `rgba(20, 14, 8, ${d.a})`;
    ctx.fillRect(d.x, d.y, d.r, d.r);
  }
  // Vignette.
  const vg = ctx.createRadialGradient(640, 400, 300, 640, 400, 760);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** Elias: navy coat, white beard, brass-buttoned, a lantern in his left hand. */
function drawKeeper(ctx, x, y, t, rng) {
  ctx.save();
  ctx.translate(x, y);
  const sway = Math.sin(t * 0.8) * 2;
  // Coat.
  ctx.fillStyle = '#26324e';
  ctx.beginPath();
  ctx.moveTo(-34 + sway, 0);
  ctx.quadraticCurveTo(-40, -90, -22, -118);
  ctx.lineTo(22, -118);
  ctx.quadraticCurveTo(40, -90, 34 + sway, 0);
  ctx.closePath();
  ctx.fill();
  // Coat buttons.
  ctx.fillStyle = '#d9a441';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath(); ctx.arc(0, -96 + i * 26, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Head and beard.
  fillEllipse(ctx, 0, -142, 22, 24, '#e8c39a');
  ctx.fillStyle = '#f2f2ea';
  ctx.beginPath();
  ctx.moveTo(-20, -138);
  ctx.quadraticCurveTo(-16, -104, 0, -100);
  ctx.quadraticCurveTo(16, -104, 20, -138);
  ctx.quadraticCurveTo(0, -128, -20, -138);
  ctx.fill();
  // Cap.
  ctx.fillStyle = '#1c2440';
  ctx.beginPath();
  ctx.ellipse(0, -158, 24, 10, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-24, -160, 48, 6);
  // Eyes.
  ctx.fillStyle = '#1c1c28';
  ctx.beginPath(); ctx.arc(-8, -144, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -144, 2, 0, Math.PI * 2); ctx.fill();
  // Arm holding a lantern out to the side.
  ctx.strokeStyle = '#26324e';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(24, -104);
  ctx.quadraticCurveTo(52, -84, 58, -58);
  ctx.stroke();
  // The lantern: brass, with a small warm flame of its own.
  ctx.fillStyle = '#8a6a1c';
  ctx.fillRect(48, -62, 22, 30);
  ctx.fillStyle = '#ffcf5e';
  ctx.fillRect(53, -54, 12, 16);
  ctx.fillStyle = '#8a6a1c';
  ctx.fillRect(46, -66, 26, 6);
  ctx.fillRect(46, -32, 26, 5);
  const lg = ctx.createRadialGradient(59, -46, 4, 59, -46, 60);
  lg.addColorStop(0, 'rgba(255, 196, 90, 0.35)');
  lg.addColorStop(1, 'rgba(255, 196, 90, 0)');
  ctx.fillStyle = lg;
  ctx.fillRect(-10, -116, 140, 140);
  // Boots.
  ctx.fillStyle = '#1c1410';
  ctx.fillRect(-32, -8, 26, 10);
  ctx.fillRect(6, -8, 26, 10);
  ctx.restore();
}
