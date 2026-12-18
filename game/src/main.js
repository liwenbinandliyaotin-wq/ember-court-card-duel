// Ember Court — Lantern Duel: input, turn flow and animation around the pure rules.
// Keyboard and mouse both play: click / 1-7 / arrows to select, Enter or a second click
// to commit, R for a fresh deal, M to mute, P to pause. ?seed=N deals a reproducible match;
// ?shot=start|play|end freezes a real-rules scene for screenshots.

import { createGame, resolveRound, advanceRound, legalPlays } from './rules.js';
import { drawTitle, drawTable, handRects, START_BUTTON, PLAY_BUTTON, AGAIN_BUTTON, W, H } from './render.js';
import { shotScene, titleSamples } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const baseSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(baseSeed) ? baseSeed : Math.floor(Math.random() * 1e9);
const shot = params.get('shot');

let screen = 'title';
let state = null;
let selected = -1;
let hover = null;
let hoverCard = -1;
let paused = false;
let revealStart = 0;
let floaters = [];
let message = '';
let messageColor = '#fff3d6';
let dealCount = 0;
const samples = titleSamples();

if (shot) {
  const scene = shotScene(shot, seed);
  screen = scene.screen;
  state = scene.state;
  selected = scene.selected;
  if (screen === 'table' && state.phase === 'choose') {
    message = 'Your move \u2014 pick a card to answer the rival.';
  }
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const TELL_PROMPT = {
  bright: 'The rival glows BRIGHT \u2014 shield up, counter it, or sacrifice a small card.',
  steady: 'The rival glows STEADY \u2014 a middling card. Answer efficiently.',
  dim: 'The rival glows DIM \u2014 a light card. Win cheap, bank your giants.',
};

function promptForRound() {
  message = TELL_PROMPT[state.tell];
  messageColor = '#fff3d6';
  // Pre-select the first affordable card so Enter alone always makes a legal play.
  selected = legalPlays(state.player)[0] ?? -1;
}

function startDuel() {
  state = createGame(seed + dealCount * 7919);
  dealCount++;
  screen = 'table';
  floaters = [];
  paused = false;
  promptForRound();
  sfx.deal();
}

function describeResult(r) {
  const notes = r.notes.length ? ` ${r.notes.join(' ')}` : '';
  if (r.outcome === 'tie') return `Dead even at ${r.pPower} \u2014 both lanterns singe for 1.${notes}`;
  if (r.outcome === 'player') {
    const counter = r.pCounter ? ' Counter! +3 power.' : '';
    const shield = r.rAbsorbed ? ` (${r.rAbsorbed} absorbed by shield)` : '';
    return `Your ${r.pCard.name} wins ${r.pPower} to ${r.rPower}.${counter} Rival takes ${r.rDamage}.${shield}${notes}`;
  }
  const counter = r.rCounter ? ' Countered! +3 power.' : '';
  const shield = r.pAbsorbed ? ` (${r.pAbsorbed} absorbed by shield)` : '';
  return `Rival\u2019s ${r.rCard.name} wins ${r.rPower} to ${r.pPower}.${counter} You take ${r.pDamage}.${shield}${notes}`;
}

function playSelected() {
  if (screen !== 'table' || !state || state.phase !== 'choose' || selected < 0) return;
  if (!legalPlays(state.player).includes(selected)) {
    message = 'Not enough energy for that card \u2014 pick a cheaper one, or bank energy with a small play.';
    messageColor = '#ff9a7a';
    return;
  }
  const result = resolveRound(state, selected);
  selected = -1;
  revealStart = performance.now();
  message = describeResult(result);
  messageColor = result.outcome === 'player' ? '#b8ecc8' : result.outcome === 'rival' ? '#ffb59a' : '#ffe9a8';
  sfx.play();
  setTimeout(() => sfx.flip(), 260);
  if (result.pCounter || result.rCounter) setTimeout(() => sfx.counter(), 520);
  if (result.outcome === 'tie') setTimeout(() => sfx.tie(), 560);
  else setTimeout(() => sfx.hit(Math.max(result.pDamage, result.rDamage) >= 6), 560);
  const now = performance.now();
  if (result.rDamage > 0) floaters.push({ text: `-${result.rDamage}`, x: W / 2 + 137, y: 300, color: '#ffb59a', born: now + 520 });
  if (result.pDamage > 0) floaters.push({ text: `-${result.pDamage}`, x: W / 2 - 137, y: 300, color: '#ff8a7a', born: now + 520 });
  if (state.phase === 'over') {
    setTimeout(() => (state.winner === 'player' ? sfx.win() : sfx.lose()), 900);
  }
}

function nextRoundIfReady(now) {
  if (!state || state.phase !== 'reveal' || shot) return;
  if (now - revealStart > 2400) {
    advanceRound(state);
    if (state.phase === 'choose') {
      promptForRound();
      sfx.deal();
    }
  }
}

function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function pointerPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = pointerPos(event);
  hover = null;
  hoverCard = -1;
  if (screen === 'title' && inRect(x, y, START_BUTTON)) hover = 'start';
  if (screen === 'table' && state) {
    if (state.phase === 'choose' && inRect(x, y, PLAY_BUTTON)) hover = 'play';
    if (state.phase === 'over' && inRect(x, y, AGAIN_BUTTON)) hover = 'again';
    if (state.phase === 'choose') {
      handRects(state.player.hand.length).forEach((r, i) => {
        if (inRect(x, y, { ...r, y: r.y - 26, h: r.h + 26 })) hoverCard = i;
      });
    }
  }
  canvas.style.cursor = hover || hoverCard >= 0 ? 'pointer' : 'default';
});

canvas.addEventListener('click', (event) => {
  if (shot || paused) return;
  const { x, y } = pointerPos(event);
  if (screen === 'title') {
    if (inRect(x, y, START_BUTTON)) startDuel();
    return;
  }
  if (!state) return;
  if (state.phase === 'over') {
    if (inRect(x, y, AGAIN_BUTTON)) startDuel();
    return;
  }
  if (state.phase !== 'choose') return;
  if (inRect(x, y, PLAY_BUTTON)) { playSelected(); return; }
  const rects = handRects(state.player.hand.length);
  for (let i = 0; i < rects.length; i++) {
    if (inRect(x, y, { ...rects[i], y: rects[i].y - 26, h: rects[i].h + 26 })) {
      if (selected === i) playSelected();
      else { selected = i; sfx.select(); }
      return;
    }
  }
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (shot) return;
  if (key === 'p' && screen === 'table') { paused = !paused; return; }
  if (paused) return;
  if (screen === 'title') {
    if (key === 'enter' || key === ' ') startDuel();
    return;
  }
  if (key === 'r') { startDuel(); return; }
  if (!state || state.phase !== 'choose') return;
  const num = Number.parseInt(key, 10);
  if (num >= 1 && num <= state.player.hand.length) {
    selected = num - 1;
    sfx.select();
  } else if (key === 'arrowleft' || key === 'arrowright') {
    const n = state.player.hand.length;
    const dir = key === 'arrowright' ? 1 : -1;
    selected = selected < 0 ? 0 : (selected + dir + n) % n;
    sfx.select();
  } else if (key === 'enter' || key === ' ') {
    if (selected < 0) selected = legalPlays(state.player)[0] ?? -1;
    else playSelected();
  }
});

function frame(now) {
  nextRoundIfReady(now);
  floaters = floaters.filter((f) => now - f.born < 1500);
  const revealT = shot ? 1 : Math.min(1, (now - revealStart) / 650);
  if (screen === 'title') {
    drawTitle(ctx, { time: now, hover, samples, seed });
  } else if (state) {
    drawTable(ctx, {
      state, time: now, selected, hover, hoverCard, paused,
      revealT, floaters, message, messageColor, muted: isMuted(),
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
