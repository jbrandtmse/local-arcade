// Moon Patrol presentation — procedural sprite painters (Story 3.10 rewrite
// of the retired Story 1.5 wrap; the vendored copy is gone and this module
// is authored to the Game-build contract). Canvas-only: every function draws
// on the kernel's injected 2d context and mutates nothing. World coordinates
// arrive already camera-shifted by the adapter. Anchoring uses the GROUND_Y
// constant imported from the shared config so the visual law and the physics
// law cannot drift apart.
import { CFG } from '../sim/config.js';

const GY = CFG.view.GROUND_Y;

const rect = (ctx, x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

// the buggy: low chassis, two dark wheels, a cyan dome, a forward gun barrel
export function drawBuggy(ctx, x, y) {
  rect(ctx, x + 3, y - 7, 8, 7, '#22242c');
  rect(ctx, x + 23, y - 7, 8, 7, '#22242c');
  rect(ctx, x + 5, y - 5, 4, 3, '#555a66');
  rect(ctx, x + 25, y - 5, 4, 3, '#555a66');
  rect(ctx, x + 2, y - 13, 30, 6, '#d95f2b');
  rect(ctx, x + 2, y - 13, 30, 2, '#ff8a4a');
  rect(ctx, x + 8, y - 19, 16, 6, '#d95f2b');
  rect(ctx, x + 10, y - 23, 10, 4, '#39c4e8');
  rect(ctx, x + 10, y - 23, 10, 1, '#a8f0ff');
  rect(ctx, x + 28, y - 12, 6, 2, '#8a8f9c');
}

// the bottom-bar spare-lives glyph: a shrunken buggy silhouette
export function drawLifeIcon(ctx, x, y) {
  rect(ctx, x + 1, y - 4, 8, 4, '#22242c');
  rect(ctx, x, y - 8, 12, 4, '#d95f2b');
  rect(ctx, x + 3, y - 11, 5, 3, '#39c4e8');
}

// rock silhouettes: the double (size 2) is a wider jagged crest; the half
// form sits lower with a blunt top
export function drawRock(ctx, o) {
  const y = GY - o.h;
  ctx.fillStyle = o.half ? '#7d766b' : '#8f887b';
  ctx.beginPath();
  if (o.size === 2 && !o.half) {
    ctx.moveTo(o.x, GY);
    ctx.lineTo(o.x + 6, y + 6);
    ctx.lineTo(o.x + 11, y);
    ctx.lineTo(o.x + 16, y + 8);
    ctx.lineTo(o.x + 22, y + 2);
    ctx.lineTo(o.x + o.w, y + 8);
    ctx.lineTo(o.x + o.w, GY);
  } else {
    ctx.moveTo(o.x, GY);
    ctx.lineTo(o.x + 3, y + 3);
    ctx.lineTo(o.x + o.w * 0.45, y);
    ctx.lineTo(o.x + o.w * 0.75, y + o.h * 0.35);
    ctx.lineTo(o.x + o.w, GY);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a89f8f';
  ctx.fillRect(Math.round(o.x + o.w * 0.3), Math.round(y + 2), 3, 2);
}

// a mine: a buried dome with a lit tip and two side fins
export function drawMine(ctx, m) {
  const y = GY - m.h;
  ctx.fillStyle = '#c8c8d0';
  ctx.beginPath();
  ctx.arc(m.x + m.w / 2, GY - 6, m.w / 2 - 1, Math.PI, 0);
  ctx.fill();
  rect(ctx, m.x + m.w / 2 - 2, GY - 12, 4, 4, '#e8e8f0');
  rect(ctx, m.x + 1, y, 2, 3, '#e8e8f0');
  rect(ctx, m.x + m.w - 3, y, 2, 3, '#e8e8f0');
}

// the rolling boulder: one disc with an off-centre highlight
export function drawBoulder(ctx, o) {
  const r = o.w / 2;
  ctx.fillStyle = '#777063';
  ctx.beginPath();
  ctx.arc(o.x + r, GY - r, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#928a7a';
  ctx.beginPath();
  ctx.arc(o.x + r - 4, GY - r - 4, 5, 0, Math.PI * 2);
  ctx.fill();
}

// the bonus plant: it sits LOW inside its crater (baseY below ground level)
export function drawPlant(ctx, o) {
  const baseY = GY + 16;
  rect(ctx, o.x + o.w / 2 - 2, baseY - o.h, 4, o.h, '#2e8f5b');
  ctx.fillStyle = '#39c07a';
  ctx.beginPath();
  ctx.arc(o.x + o.w / 2, baseY - o.h, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b6f0c8';
  ctx.beginPath();
  ctx.arc(o.x + o.w / 2 - 2, baseY - o.h - 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

// the tank: tracks, a leftward barrel, a boxy turret
export function drawTank(ctx, o) {
  const y = GY - o.h;
  rect(ctx, o.x, GY - 8, o.w, 8, '#3c4636');
  ctx.fillStyle = '#556248';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(o.x + 6 + i * 10, GY - 3, 3, 0, 7);
    ctx.fill();
  }
  rect(ctx, o.x + 8, y, 22, 9, '#4a5741');
  rect(ctx, o.x, y + 2, 10, 3, '#556248');
  rect(ctx, o.x + 14, y - 3, 8, 3, '#556248');
}

// saucers: colour says role (bomber green, crater-digger purple, rammer red),
// the lamp row chases its spin
export function drawUfo(ctx, e) {
  const body = e.type === 'crater' ? '#c86adf' : e.type === 'rammer' ? '#df6a6a' : '#6adf8a';
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y, e.w / 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y - 4, e.w / 5, 5, 0, Math.PI, 0);
  ctx.fill();
  const spin = Math.floor(e.spin * 4) % 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = (i + spin) % 4 < 2 ? '#ffe66a' : '#3a3a2a';
    ctx.fillRect(Math.round(e.x - e.w / 2 + 5 + i * 7), Math.round(e.y + 2), 3, 2);
  }
}

// the lander: a boxed descent capsule with planted legs — its touchdown
// ends the run, so it paints visibly heavier than the saucers
export function drawLander(ctx, e) {
  ctx.fillStyle = '#c9b98f';
  ctx.beginPath();
  ctx.moveTo(e.x - 10, e.y + 6);
  ctx.lineTo(e.x - 6, e.y - 8);
  ctx.lineTo(e.x + 6, e.y - 8);
  ctx.lineTo(e.x + 10, e.y + 6);
  ctx.closePath();
  ctx.fill();
  rect(ctx, e.x - 4, e.y - 3, 8, 5, '#39506e');
  rect(ctx, e.x - 12, e.y + 10, 4, 2, '#8a8f9c');
  rect(ctx, e.x + 8, e.y + 10, 4, 2, '#8a8f9c');
  rect(ctx, e.x - 9, e.y + 6, 2, 5, '#8a8f9c');
  rect(ctx, e.x + 7, e.y + 6, 2, 5, '#8a8f9c');
  ctx.fillStyle = '#ff5f5f';
  ctx.beginPath();
  ctx.arc(e.x, e.y + 8, 2, 0, 7);
  ctx.fill();
}

// the rear car: a nose-left wedge with a headlight
export function drawHover(ctx, e) {
  const y = GY - e.h;
  const half = e.w / 2;
  ctx.fillStyle = '#6a7ad9';
  ctx.beginPath();
  ctx.moveTo(e.x - half, y + 12);
  ctx.lineTo(e.x - half + 6, y + 2);
  ctx.lineTo(e.x + half - 4, y);
  ctx.lineTo(e.x + half, y + 12);
  ctx.closePath();
  ctx.fill();
  rect(ctx, e.x - 6, y + 3, 8, 4, '#39c4e8');
  rect(ctx, e.x + half - 2, y + 4, 3, 3, '#ffe66a');
}

export function drawBulletFwd(ctx, b) { rect(ctx, b.x, b.y, b.w, b.h, '#ffe66a'); }
export function drawBulletUp(ctx, b) { rect(ctx, b.x, b.y, b.w, b.h, '#7ee0ff'); }

export function drawBomb(ctx, bo) {
  ctx.fillStyle = '#ff7a5f';
  ctx.beginPath();
  ctx.arc(bo.x, bo.y + bo.r, bo.r, 0, 7);
  ctx.fill();
}

export function drawShell(ctx, s) { rect(ctx, s.x, s.y, s.w, s.h, '#ff9f5f'); }

// letter gates: majors are a solid pylon with the letter painted on it;
// minors are a thin post
export function drawGateMarker(ctx, screenX, letterIdx, major, passed) {
  if (screenX < 20 || screenX > 620) return;
  const col = passed ? '#3f7f4f' : major ? '#ffcf4e' : '#6a86c9';
  ctx.globalAlpha = 0.9;
  if (major) {
    rect(ctx, screenX, GY - 46, 14, 46, col);
    rect(ctx, screenX, GY - 46, 14, 4, '#ffffff');
    ctx.fillStyle = '#101018';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String.fromCharCode(65 + letterIdx), screenX + 7, GY - 26);
    ctx.textAlign = 'left';
  } else {
    rect(ctx, screenX, GY - 22, 2, 22, col);
  }
  ctx.globalAlpha = 1;
}
