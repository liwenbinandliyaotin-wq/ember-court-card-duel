// Canvas rendering for Ember Court: a lantern-lit night table, hand-drawn suit icons
// (flame, droplet, thorn, lantern — no emoji, no image assets), big readable card faces,
// life/energy/shield panels, the rival's telegraphed glow, and title / victory / defeat screens.

import { SUITS } from './cards.js';
import { START_LIFE, ENERGY_CAP } from './rules.js';

export const W = 1280;
export const H = 800;

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, -apple-system, sans-serif';

export const START_BUTTON = { x: 490, y: 618, w: 300, h: 64 };
export const PLAY_BUTTON = { x: 1086, y: 600, w: 172, h: 62 };
export const AGAIN_BUTTON = { x: 490, y: 545, w: 300, h: 62 };

const HAND_ZONE_W = 840; // centred zone; cards shrink as the hand grows past five
const HAND_CARD = { maxW: 148, gap: 12, y: 552 };
const DUEL_CARD = { w: 158, h: 222, y: 238 };
const BACK_CARD = { w: 76, h: 108, gap: 10, y: 74 };

export function handRects(count) {
  const w = Math.min(HAND_CARD.maxW, (HAND_ZONE_W - (count - 1) * HAND_CARD.gap) / count);
  const h = w * 1.405;
  const total = count * w + (count - 1) * HAND_CARD.gap;
  const x0 = (W - total) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: x0 + i * (w + HAND_CARD.gap), y: HAND_CARD.y + (208 - h), w, h,
  }));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Deterministic starfield / fireflies so every frame (and screenshot) matches.
const STARS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 137.5) % W, y: (i * 89.3) % 300, r: 0.8 + (i % 3) * 0.6, p: i * 0.7,
}));

function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#17122b');
  sky.addColorStop(0.55, '#241a3d');
  sky.addColorStop(1, '#1a1226');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 0.001 + s.p);
    ctx.fillStyle = '#ffeec2';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Hanging lanterns along the top.
  for (let i = 0; i < 7; i++) {
    const x = 110 + i * 176;
    const sway = Math.sin(time * 0.0009 + i * 1.3) * 5;
    const y = 44 + (i % 2) * 16;
    ctx.strokeStyle = 'rgba(255,214,140,.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + sway, y - 16); ctx.stroke();
    const glow = ctx.createRadialGradient(x + sway, y, 2, x + sway, y, 58);
    glow.addColorStop(0, 'rgba(255,190,90,.5)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x + sway, y, 58, 0, Math.PI * 2); ctx.fill();
    drawLanternIcon(ctx, x + sway, y, 17, '#ffcf7d');
  }
  // The table: a wide felt ellipse with a wooden rim.
  ctx.save();
  ctx.translate(W / 2, 452);
  ctx.scale(1, 0.52);
  ctx.fillStyle = '#4a2f1d';
  ctx.beginPath(); ctx.arc(0, 0, 612, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d3b24';
  ctx.beginPath(); ctx.arc(0, 0, 592, 0, Math.PI * 2); ctx.fill();
  const felt = ctx.createRadialGradient(0, -60, 80, 0, 0, 580);
  felt.addColorStop(0, '#2c5f52');
  felt.addColorStop(0.7, '#21483e');
  felt.addColorStop(1, '#18362e');
  ctx.fillStyle = felt;
  ctx.beginPath(); ctx.arc(0, 0, 566, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,.28)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 470, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

// ---- Suit icons, drawn as shapes so colour and silhouette both carry the suit ----

export function drawSuitIcon(ctx, suit, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (suit === 'ember') {
    // Flame: two nested teardrops leaning right.
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.75, -size * 0.25, size * 0.62, size * 0.45, size * 0.34, size * 0.78);
    ctx.bezierCurveTo(size * 0.12, size * 1.0, -size * 0.5, size * 0.95, -size * 0.62, size * 0.5);
    ctx.bezierCurveTo(-size * 0.72, size * 0.1, -size * 0.3, -size * 0.35, 0, -size);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath();
    ctx.moveTo(size * 0.05, -size * 0.25);
    ctx.bezierCurveTo(size * 0.42, size * 0.15, size * 0.36, size * 0.6, size * 0.1, size * 0.78);
    ctx.bezierCurveTo(-size * 0.22, size * 0.72, -size * 0.3, size * 0.25, size * 0.05, -size * 0.25);
    ctx.fill();
  } else if (suit === 'tide') {
    // Droplet with a wave cut.
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.55, -size * 0.3, size * 0.72, size * 0.12, size * 0.72, size * 0.42);
    ctx.bezierCurveTo(size * 0.72, size * 0.85, size * 0.4, size, 0, size);
    ctx.bezierCurveTo(-size * 0.4, size, -size * 0.72, size * 0.85, -size * 0.72, size * 0.42);
    ctx.bezierCurveTo(-size * 0.72, size * 0.12, -size * 0.55, -size * 0.3, 0, -size);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.26, size * 0.38, size * 0.16, size * 0.3, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'thorn') {
    // Thorn sprig: a curved stem with three spikes and two leaves.
    ctx.lineWidth = size * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-size * 0.15, size);
    ctx.quadraticCurveTo(size * 0.28, size * 0.1, -size * 0.05, -size);
    ctx.stroke();
    for (const [sx, sy, dir] of [[0.12, -0.55, 1], [0.2, 0.05, 1], [-0.02, 0.5, -1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * size, sy * size);
      ctx.lineTo((sx + dir * 0.62) * size, (sy - 0.28) * size);
      ctx.lineTo((sx + dir * 0.1) * size, (sy + 0.22) * size);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(-size * 0.48, -size * 0.28, size * 0.34, size * 0.15, -0.7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawLanternIcon(ctx, 0, 0, size, color);
  }
  ctx.restore();
}

function drawLanternIcon(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.6, size * 0.11);
  rr(ctx, -size * 0.62, -size * 0.78, size * 1.24, size * 1.56, size * 0.34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.34, -size * 0.78);
  ctx.lineTo(size * 0.34, -size * 0.78);
  ctx.moveTo(0, -size * 0.78);
  ctx.lineTo(0, -size * 1.02);
  ctx.stroke();
  // Inner flame.
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.42);
  ctx.bezierCurveTo(size * 0.34, -size * 0.05, size * 0.28, size * 0.3, 0, size * 0.48);
  ctx.bezierCurveTo(-size * 0.28, size * 0.3, -size * 0.34, -size * 0.05, 0, -size * 0.42);
  ctx.fill();
  ctx.restore();
}

// ---- Cards ----

export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.glow) {
    ctx.shadowColor = opts.glow;
    ctx.shadowBlur = 26;
  }
  ctx.shadowColor = opts.glow || 'rgba(0,0,0,.45)';
  ctx.shadowBlur = opts.glow ? 26 : 10;
  ctx.shadowOffsetY = 5;
  rr(ctx, x, y, w, h, 14);
  const face = ctx.createLinearGradient(x, y, x, y + h);
  face.addColorStop(0, '#fffaf0');
  face.addColorStop(1, suit.pale);
  ctx.fillStyle = face;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.strokeStyle = opts.selected ? '#ffd166' : suit.dark;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  // Suit banner across the top.
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, h * 0.2);
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.fillRect(x, y + h * 0.2, w, 3);
  ctx.restore();
  // Big value, top-left in the banner; cost pips top-right.
  text(ctx, String(card.value), x + w * 0.17, y + h * 0.105, `800 ${Math.round(h * 0.17)}px ${SANS}`, '#ffffff');
  for (let i = 0; i < card.cost; i++) {
    const px = x + w - 16 - i * 19;
    const py = y + h * 0.105;
    ctx.fillStyle = opts.unaffordable ? '#ff8a7a' : '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(px, py - 8); ctx.lineTo(px + 7, py); ctx.lineTo(px, py + 8); ctx.lineTo(px - 7, py);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // Suit icon, large in the middle.
  drawSuitIcon(ctx, card.suit, x + w / 2, y + h * 0.44, h * 0.155, suit.color);
  // Name and effect.
  text(ctx, card.name, x + w / 2, y + h * 0.7, `700 ${Math.round(h * 0.082)}px ${SERIF}`, '#2b2135');
  text(ctx, suit.name.toUpperCase(), x + w / 2, y + h * 0.785, `700 ${Math.round(h * 0.062)}px ${SANS}`, suit.dark);
  // Effect pill at the foot.
  const pillW = w * 0.86;
  rr(ctx, x + (w - pillW) / 2, y + h * 0.845, pillW, h * 0.115, 9);
  ctx.fillStyle = suit.dark;
  ctx.fill();
  text(ctx, card.effect, x + w / 2, y + h * 0.905, `700 ${Math.round(h * 0.068)}px ${SANS}`, '#fff6e0');
  if (opts.dimmed) {
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = 'rgba(20,14,34,.52)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, glowColor = null) {
  ctx.save();
  ctx.shadowColor = glowColor || 'rgba(0,0,0,.45)';
  ctx.shadowBlur = glowColor ? 22 : 8;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 10);
  const back = ctx.createLinearGradient(x, y, x + w, y + h);
  back.addColorStop(0, '#3a2a63');
  back.addColorStop(1, '#241a45');
  ctx.fillStyle = back;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c9a44e';
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 8);
  ctx.stroke();
  drawLanternIcon(ctx, x + w / 2, y + h / 2, h * 0.24, '#ffcf7d');
  ctx.restore();
}

// ---- Panels and HUD ----

function drawLifeBar(ctx, x, y, w, life, shield) {
  const frac = Math.max(0, Math.min(1, life / START_LIFE));
  rr(ctx, x, y, w, 18, 9);
  ctx.fillStyle = 'rgba(0,0,0,.5)';
  ctx.fill();
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, (w - 4) * frac, 14, 7);
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, life <= 6 ? '#e23b3b' : '#f08c3a');
    g.addColorStop(1, life <= 6 ? '#ff7a5c' : '#ffc65c');
    ctx.fillStyle = g;
    ctx.fill();
  }
  text(ctx, `${Math.max(0, life)} / ${START_LIFE}`, x + w / 2, y + 10, `800 14px ${SANS}`, '#ffffff');
  if (shield > 0) {
    text(ctx, `SHIELD ${shield}`, x + w + 52, y + 10, `800 14px ${SANS}`, '#9fd8ff');
  }
}

function drawEnergy(ctx, x, y, energy) {
  text(ctx, 'ENERGY', x, y, `700 12px ${SANS}`, '#cdbfe8', 'left');
  for (let i = 0; i < ENERGY_CAP; i++) {
    const px = x + 66 + i * 20;
    ctx.beginPath();
    ctx.moveTo(px, y - 8); ctx.lineTo(px + 7, y); ctx.lineTo(px, y + 8); ctx.lineTo(px - 7, y);
    ctx.closePath();
    ctx.fillStyle = i < energy ? '#ffd166' : 'rgba(255,255,255,.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(22,16,40,.82)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,214,140,.4)';
  ctx.stroke();
}

function drawDuelistPanel(ctx, x, y, title, side, accent) {
  panel(ctx, x, y, 308, 104);
  drawLanternIcon(ctx, x + 30, y + 30, 16, accent);
  text(ctx, title, x + 56, y + 28, `800 19px ${SERIF}`, '#fff3d6', 'left');
  text(ctx, `Duels won ${side.wins}   ·   Deck ${side.deck.length}`, x + 56, y + 52, `600 14px ${SANS}`, '#cdbfe8', 'left');
  drawLifeBar(ctx, x + 18, y + 60, 196, side.life, side.shield);
  drawEnergy(ctx, x + 18, y + 92, side.energy);
}

// ---- Screens ----

export function drawTitle(ctx, view) {
  drawBackdrop(ctx, view.time);
  text(ctx, 'EMBER COURT', W / 2, 128, `800 84px ${SERIF}`, '#ffd98a');
  text(ctx, 'L A N T E R N   D U E L', W / 2, 186, `700 30px ${SANS}`, '#e8ddff');
  text(ctx, 'A card duel under the hanging lanterns. Read the rival\u2019s glow, answer with the right suit.', W / 2, 228, `400 19px ${SANS}`, '#cdbfe8');

  // The counter cycle, shown with the three sample cards.
  const samples = view.samples;
  const positions = [{ x: 196, y: 268, rot: -0.06 }, { x: 566, y: 256, rot: 0 }, { x: 936, y: 268, rot: 0.06 }];
  samples.forEach((card, i) => {
    const p = positions[i];
    ctx.save();
    ctx.translate(p.x + 74, p.y + 104);
    ctx.rotate(p.rot);
    drawCard(ctx, -74, -104, 148, 208, card, {});
    ctx.restore();
  });
  const beats = [['Ember burns Thorn', 438], ['Thorn drinks Tide', 808]];
  for (const [label, x] of beats) {
    text(ctx, '\u25B6', x, 348, `700 26px ${SANS}`, '#ffd166');
    text(ctx, label, x, 384, `700 16px ${SANS}`, '#ffe9b8');
  }
  text(ctx, '\u21A9  and Tide drowns Ember, closing the cycle', W / 2, 516, `700 16px ${SANS}`, '#a8d4ff');
  text(ctx, 'Countering suit: +3 power  ·  Higher power deals the difference  ·  Tie: both take 1  ·  First to 0 life falls', W / 2, 552, `600 18px ${SANS}`, '#f2e9ff');
  text(ctx, 'Energy banks between rounds \u2014 save up for the Emberheart. The rival\u2019s lantern glows bright, steady or dim with its card.', W / 2, 582, `400 16px ${SANS}`, '#cdbfe8');

  drawButton(ctx, START_BUTTON, 'START THE DUEL', view.hover === 'start');
  text(ctx, 'Mouse: click a card, click again to play  ·  Keys 1-7 select, Enter plays, R restart, M mute, P pause', W / 2, 724, `400 15px ${SANS}`, '#9d8fc4');
  text(ctx, `Seed ${view.seed} \u2014 add ?seed=N to the address for a different deal`, W / 2, 752, `400 14px ${SANS}`, '#7d6fa8');
}

export function drawButton(ctx, rect, label, hovered, disabled = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (disabled) { g.addColorStop(0, '#4a4258'); g.addColorStop(1, '#38304a'); }
  else if (hovered) { g.addColorStop(0, '#ffb84d'); g.addColorStop(1, '#e8572a'); }
  else { g.addColorStop(0, '#f59a3c'); g.addColorStop(1, '#d94f22'); }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = disabled ? '#6a5f82' : '#ffe1a8';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, `800 22px ${SANS}`, disabled ? '#a99cc4' : '#ffffff');
  ctx.restore();
}

const TELL_TEXT = {
  bright: ['BRIGHT', 'a heavy card is coming', '#ffb84d'],
  steady: ['STEADY', 'a middling card', '#ffe9a8'],
  dim: ['DIM', 'a light card \u2014 don\u2019t waste a giant', '#9fd8ff'],
};

export function drawTable(ctx, view) {
  const { state, time } = view;
  drawBackdrop(ctx, time);

  // Rival panel top-left, round/score top-right.
  drawDuelistPanel(ctx, 24, 18, 'RIVAL \u00b7 Lantern Keeper', state.rival, '#ffb84d');
  panel(ctx, W - 332, 18, 308, 104);
  text(ctx, `ROUND ${state.round}`, W - 178, 44, `800 24px ${SERIF}`, '#fff3d6');
  text(ctx, `Score  You ${state.player.wins} \u2014 ${state.rival.wins} Rival`, W - 178, 76, `700 17px ${SANS}`, '#e8ddff');
  text(ctx, view.muted ? 'M unmute \u00b7 R restart' : 'M mute \u00b7 R restart \u00b7 P pause', W - 178, 100, `400 13px ${SANS}`, '#9d8fc4');

  // Rival hand, face down, with the committed card glowing by its tell.
  const rivalCount = state.rival.hand.length + (state.rival.played ? 1 : 0);
  const backTotal = Math.max(1, rivalCount) * BACK_CARD.w + (Math.max(1, rivalCount) - 1) * BACK_CARD.gap;
  let bx = (W - backTotal) / 2;
  const glow = { bright: 'rgba(255,150,50,.95)', steady: 'rgba(255,220,140,.75)', dim: 'rgba(120,190,255,.8)' }[state.tell];
  for (let i = 0; i < state.rival.hand.length; i++) {
    const committed = state.phase === 'choose' && i === state.rivalPick;
    drawCardBack(ctx, bx, BACK_CARD.y + (committed ? -8 : 0), BACK_CARD.w, BACK_CARD.h, committed ? glow : null);
    bx += BACK_CARD.w + BACK_CARD.gap;
  }
  // The tell banner.
  if (state.phase === 'choose') {
    const [word, hint, color] = TELL_TEXT[state.tell];
    panel(ctx, W / 2 - 330, 198, 660, 32);
    drawLanternIcon(ctx, W / 2 - 296, 214, 11, color);
    text(ctx, `Rival\u2019s lantern glows ${word} \u2014 ${hint}`, W / 2 + 14, 215, `700 17px ${SANS}`, color);
  }

  // Duel slots in the centre.
  const slotY = DUEL_CARD.y + 26;
  const pSlotX = W / 2 - DUEL_CARD.w - 58;
  const rSlotX = W / 2 + 58;
  for (const [sx, label] of [[pSlotX, 'YOUR CARD'], [rSlotX, 'RIVAL CARD']]) {
    rr(ctx, sx, slotY, DUEL_CARD.w, DUEL_CARD.h, 14);
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fill();
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,214,140,.45)';
    rr(ctx, sx, slotY, DUEL_CARD.w, DUEL_CARD.h, 14);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, label, sx + DUEL_CARD.w / 2, slotY + DUEL_CARD.h / 2, `700 15px ${SANS}`, 'rgba(255,233,184,.55)');
  }
  text(ctx, 'VS', W / 2, slotY + DUEL_CARD.h / 2, `800 34px ${SERIF}`, '#ffd166');

  const result = state.lastResult;
  // Between rounds the last duel stays face-up in the slots, so the table tells its story.
  if (state.phase === 'choose' && result) {
    drawCard(ctx, pSlotX, slotY, DUEL_CARD.w, DUEL_CARD.h, result.pCard, { dimmed: result.outcome === 'rival' });
    drawCard(ctx, rSlotX, slotY, DUEL_CARD.w, DUEL_CARD.h, result.rCard, { dimmed: result.outcome === 'player' });
    powerBadge(ctx, pSlotX + DUEL_CARD.w / 2, slotY - 16, result.pPower, result.pCounter);
    powerBadge(ctx, rSlotX + DUEL_CARD.w / 2, slotY - 16, result.rPower, result.rCounter);
    text(ctx, `LAST DUEL \u00b7 ROUND ${result.round}`, W / 2, slotY - 16, `700 13px ${SANS}`, '#cdbfe8');
  }
  if (state.player.played) {
    const lift = view.revealT < 1 ? (1 - view.revealT) * 90 : 0;
    drawCard(ctx, pSlotX, slotY + lift, DUEL_CARD.w, DUEL_CARD.h, state.player.played, {
      glow: result && result.outcome === 'player' ? 'rgba(255,209,102,.9)' : null,
    });
    if (result) powerBadge(ctx, pSlotX + DUEL_CARD.w / 2, slotY - 16, result.pPower, result.pCounter);
  }
  if (state.rival.played) {
    // Flip in: squash horizontally for the first half of the reveal.
    const flip = Math.min(1, view.revealT * 1.6);
    const scaleX = Math.abs(flip * 2 - 1);
    ctx.save();
    ctx.translate(rSlotX + DUEL_CARD.w / 2, 0);
    ctx.scale(Math.max(0.04, scaleX), 1);
    if (flip < 0.5) drawCardBack(ctx, -DUEL_CARD.w / 2, slotY, DUEL_CARD.w, DUEL_CARD.h);
    else drawCard(ctx, -DUEL_CARD.w / 2, slotY, DUEL_CARD.w, DUEL_CARD.h, state.rival.played, {
      glow: result && result.outcome === 'rival' ? 'rgba(255,120,90,.9)' : null,
    });
    ctx.restore();
    if (result && flip >= 0.5) powerBadge(ctx, rSlotX + DUEL_CARD.w / 2, slotY - 16, result.rPower, result.rCounter);
  }

  // Result / prompt banner under the duel.
  const bannerY = slotY + DUEL_CARD.h + 30;
  if (view.message) {
    panel(ctx, W / 2 - 420, bannerY - 20, 840, 40);
    text(ctx, view.message, W / 2, bannerY + 1, `700 19px ${SANS}`, view.messageColor || '#fff3d6');
  }

  // Player panel mid-left (clear of a wide hand), play button bottom-right.
  drawDuelistPanel(ctx, 24, 452, 'YOU \u00b7 Ember Court', state.player, '#ffd166');
  text(ctx, 'Your hand \u2014 click a card,', 28, 592, `400 14px ${SANS}`, '#9d8fc4', 'left');
  text(ctx, 'click again to play it', 28, 614, `400 14px ${SANS}`, '#9d8fc4', 'left');
  if (state.phase === 'choose') {
    drawButton(ctx, PLAY_BUTTON, 'PLAY CARD', view.hover === 'play', view.selected < 0);
    text(ctx, 'or press Enter', PLAY_BUTTON.x + PLAY_BUTTON.w / 2, PLAY_BUTTON.y + PLAY_BUTTON.h + 20, `400 13px ${SANS}`, '#9d8fc4');
  }

  // Player hand.
  const rects = handRects(state.player.hand.length);
  state.player.hand.forEach((card, i) => {
    const r = rects[i];
    const selected = i === view.selected;
    const affordable = card.cost <= state.player.energy;
    const hoverLift = view.hoverCard === i && state.phase === 'choose' ? 12 : 0;
    drawCard(ctx, r.x, r.y - (selected ? 26 : hoverLift), r.w, r.h, card, {
      selected,
      dimmed: !affordable && state.phase === 'choose',
      unaffordable: !affordable,
      glow: selected ? 'rgba(255,209,102,.85)' : null,
    });
    // Key number chip.
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h + 14, 11, 0, Math.PI * 2);
    ctx.fillStyle = selected ? '#ffd166' : 'rgba(22,16,40,.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,140,.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, String(i + 1), r.x + r.w / 2, r.y + r.h + 15, `800 13px ${SANS}`, selected ? '#3a2405' : '#ffe9b8');
  });

  // Damage floaters.
  for (const f of view.floaters) {
    const t = (time - f.born) / 1400;
    if (t < 0 || t > 1) continue;
    ctx.globalAlpha = 1 - t * t;
    text(ctx, f.text, f.x, f.y - t * 64, `800 34px ${SANS}`, f.color);
    ctx.globalAlpha = 1;
  }

  if (state.phase === 'over') drawGameOver(ctx, view);
  if (view.paused) {
    ctx.fillStyle = 'rgba(10,8,20,.72)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'PAUSED', W / 2, H / 2 - 20, `800 54px ${SERIF}`, '#ffd98a');
    text(ctx, 'Press P to resume', W / 2, H / 2 + 30, `400 18px ${SANS}`, '#e8ddff');
  }
}

function powerBadge(ctx, x, y, power, countered) {
  const label = countered ? `POWER ${power} (+3 counter)` : `POWER ${power}`;
  ctx.font = `800 15px ${SANS}`;
  const w = ctx.measureText(label).width + 26;
  rr(ctx, x - w / 2, y - 15, w, 30, 15);
  ctx.fillStyle = countered ? '#e8572a' : 'rgba(22,16,40,.9)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffd166';
  rr(ctx, x - w / 2, y - 15, w, 30, 15);
  ctx.stroke();
  text(ctx, label, x, y + 1, `800 15px ${SANS}`, '#ffffff');
}

function drawGameOver(ctx, view) {
  const { state } = view;
  ctx.fillStyle = 'rgba(10,8,20,.72)';
  ctx.fillRect(0, 0, W, H);
  rr(ctx, W / 2 - 330, 158, 660, 500, 18);
  ctx.fillStyle = '#1e1638';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,214,140,.55)';
  rr(ctx, W / 2 - 330, 158, 660, 500, 18);
  ctx.stroke();
  const won = state.winner === 'player';
  const draw = state.winner === 'draw';
  // A ring of lanterns around the verdict.
  for (let i = 0; i < 9; i++) {
    const x = W / 2 - 264 + i * 66;
    drawLanternIcon(ctx, x, 222, 15, won ? '#ffd166' : draw ? '#cdbfe8' : '#8a7ba8');
  }
  text(ctx, won ? 'VICTORY' : draw ? 'A DRAWN DUEL' : 'DEFEAT', W / 2, 292, `800 68px ${SERIF}`, won ? '#ffd166' : draw ? '#e8ddff' : '#ff9a7a');
  text(ctx, won
    ? 'The rival\u2019s lantern gutters out. The court is yours tonight.'
    : draw
      ? 'Both lanterns fade together. Honours even.'
      : 'Your lantern gutters out. The rival keeps the court \u2014 this time.',
  W / 2, 344, `400 18px ${SANS}`, '#e8ddff');
  const lines = [
    `Final life    You ${Math.max(0, state.player.life)}  \u2014  ${Math.max(0, state.rival.life)} Rival`,
    `Duels won    You ${state.player.wins}  \u2014  ${state.rival.wins} Rival`,
    `Rounds played    ${state.log.length}`,
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 402 + i * 38, `700 21px ${SANS}`, '#fff3d6'));
  drawButton(ctx, AGAIN_BUTTON, 'PLAY AGAIN', view.hover === 'again');
  text(ctx, 'or press R for a fresh deal', W / 2, AGAIN_BUTTON.y + AGAIN_BUTTON.h + 24, `400 14px ${SANS}`, '#9d8fc4');
}
