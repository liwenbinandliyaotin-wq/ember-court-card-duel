// Lantern Duel rules, kept apart from rendering so Node tests can import and simulate them.
// Each round the rival secretly commits a card and its lantern glow telegraphs the strength
// (bright / steady / dim). You answer with one card: countering suits gain +3 power, the
// higher power deals the difference as damage (capped), a tie singes both duelists for 1.
// Energy banks between rounds, so saving up for an Emberheart is a real decision.

import { buildDeck, powerOf, counters, SPECIALS } from './cards.js';
import { makeRng, pickWeighted } from './random.js';

export const START_LIFE = 20;
export const HAND_SIZE = 5;
export const MAX_HAND = 7;
export const ENERGY_PER_ROUND = 3;
export const ENERGY_CAP = 6;
export const ENERGY_FLOOR = 3;
export const DAMAGE_CAP = 7;
export const MAX_ROUNDS = 60;

function makeSide(rng) {
  return {
    life: START_LIFE, shield: 0, energy: ENERGY_FLOOR,
    deck: buildDeck(rng), hand: [], wins: 0, played: null,
  };
}

function drawTo(side, target) {
  while (side.hand.length < target && side.deck.length > 0) side.hand.push(side.deck.pop());
}

function drawCards(side, count) {
  let drawn = 0;
  while (drawn < count && side.hand.length < MAX_HAND && side.deck.length > 0) {
    side.hand.push(side.deck.pop());
    drawn++;
  }
  return drawn;
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed, rng, round: 1, phase: 'choose', winner: null,
    player: makeSide(rng), rival: makeSide(rng),
    rivalPick: -1, tell: 'steady', lastResult: null, log: [],
  };
  drawTo(state.player, HAND_SIZE);
  drawTo(state.rival, HAND_SIZE);
  commitRival(state);
  return state;
}

export function legalPlays(side) {
  const out = [];
  side.hand.forEach((card, i) => { if (card.cost <= side.energy) out.push(i); });
  return out;
}

export function tellOf(card) {
  if (card.value >= 7) return 'bright';
  if (card.value >= 4) return 'steady';
  return 'dim';
}

function commitRival(state) {
  state.rivalPick = aiChoose(state, 'rival');
  state.tell = tellOf(state.rival.hand[state.rivalPick]);
}

// Damage through shield; returns how much life was actually lost.
function applyDamage(side, amount) {
  const absorbed = Math.min(side.shield, amount);
  side.shield -= absorbed;
  const lost = amount - absorbed;
  side.life -= lost;
  return { absorbed, lost };
}

function applySpecial(side, card) {
  if (card.kind === 'aegis') { side.shield += 5; return 'gains 5 shield'; }
  if (card.kind === 'secondwind') { const n = drawCards(side, 2); return `draws ${n}`; }
  return null;
}

// Resolve one duel. playerIndex must be a legal play. Sets phase 'reveal' (or 'over').
export function resolveRound(state, playerIndex) {
  if (state.phase !== 'choose') throw new Error(`cannot play in phase ${state.phase}`);
  const legal = legalPlays(state.player);
  if (!legal.includes(playerIndex)) throw new Error(`illegal play ${playerIndex}`);
  const pCard = state.player.hand.splice(playerIndex, 1)[0];
  const rCard = state.rival.hand.splice(state.rivalPick, 1)[0];
  state.player.energy -= pCard.cost;
  state.rival.energy -= rCard.cost;
  state.player.played = pCard;
  state.rival.played = rCard;

  const pPower = powerOf(pCard, rCard);
  const rPower = powerOf(rCard, pCard);
  const notes = [];
  const pNote = applySpecial(state.player, pCard);
  const rNote = applySpecial(state.rival, rCard);
  if (pNote) notes.push(`You ${pNote}.`);
  if (rNote) notes.push(`Rival ${rNote}.`);

  let outcome = 'tie';
  let pDamage = 0, rDamage = 0;
  if (pPower > rPower) {
    outcome = 'player';
    rDamage = Math.min(DAMAGE_CAP, pPower - rPower);
    if (pCard.kind === 'emberheart') rDamage = Math.min(DAMAGE_CAP + 5, rDamage * 2);
    state.player.wins++;
  } else if (rPower > pPower) {
    outcome = 'rival';
    pDamage = Math.min(DAMAGE_CAP, rPower - pPower);
    if (rCard.kind === 'emberheart') pDamage = Math.min(DAMAGE_CAP + 5, pDamage * 2);
    state.rival.wins++;
  } else {
    pDamage = 1; rDamage = 1;
  }
  const pHit = applyDamage(state.player, pDamage);
  const rHit = applyDamage(state.rival, rDamage);

  state.lastResult = {
    round: state.round, pCard, rCard, pPower, rPower, outcome,
    pCounter: counters(pCard, rCard), rCounter: counters(rCard, pCard),
    pDamage, rDamage, pLost: pHit.lost, rLost: rHit.lost,
    pAbsorbed: pHit.absorbed, rAbsorbed: rHit.absorbed, notes,
  };
  state.log.push(state.lastResult);
  state.phase = 'reveal';
  checkEnd(state);
  return state.lastResult;
}

function finishByLife(state) {
  if (state.player.life > state.rival.life) state.winner = 'player';
  else if (state.rival.life > state.player.life) state.winner = 'rival';
  else state.winner = 'draw';
  state.phase = 'over';
}

function checkEnd(state) {
  if (state.player.life <= 0 && state.rival.life <= 0) { state.winner = 'draw'; state.phase = 'over'; }
  else if (state.rival.life <= 0) { state.winner = 'player'; state.phase = 'over'; }
  else if (state.player.life <= 0) { state.winner = 'rival'; state.phase = 'over'; }
}

// Move from reveal to the next round: refill energy (banked energy persists), redraw, recommit.
export function advanceRound(state) {
  if (state.phase === 'over') return state;
  if (state.phase !== 'reveal') throw new Error(`cannot advance in phase ${state.phase}`);
  state.round++;
  for (const side of [state.player, state.rival]) {
    side.energy = Math.min(ENERGY_CAP, Math.max(ENERGY_FLOOR, side.energy + ENERGY_PER_ROUND));
    side.played = null;
    drawTo(side, HAND_SIZE);
  }
  if (state.round > MAX_ROUNDS || state.player.hand.length === 0 || state.rival.hand.length === 0) {
    finishByLife(state);
    return state;
  }
  state.phase = 'choose';
  commitRival(state);
  return state;
}

// ---- The rival (and any AI duelist) ----

// What an unknown opposing card might be: the full deck composition, as {suit, value, kind}.
const FOE_POOL = (() => {
  const pool = [];
  for (const suit of ['ember', 'tide', 'thorn']) {
    for (let value = 1; value <= 9; value++) pool.push({ suit, value, kind: 'suit' });
  }
  for (const def of SPECIALS) {
    for (let i = 0; i < def.copies; i++) pool.push({ suit: 'lantern', value: def.value, kind: def.kind });
  }
  return pool;
})();

export function expectedValue(state, sideKey, card) {
  const me = state[sideKey];
  const foe = state[sideKey === 'player' ? 'rival' : 'player'];
  let total = 0;
  for (const foeCard of FOE_POOL) {
    const mine = powerOf(card, foeCard);
    const theirs = powerOf(foeCard, card);
    if (mine > theirs) {
      let dmg = Math.min(DAMAGE_CAP, mine - theirs);
      if (card.kind === 'emberheart') dmg = Math.min(DAMAGE_CAP + 5, dmg * 2);
      total += dmg + 0.9; // damage plus the round-win itself
      if (dmg >= foe.life + foe.shield) total += 6; // lethal is worth chasing
    } else if (theirs > mine) {
      let dmg = Math.min(DAMAGE_CAP, theirs - mine);
      if (foeCard.kind === 'emberheart') dmg = Math.min(DAMAGE_CAP + 5, dmg * 2);
      total -= Math.max(0, dmg - me.shield) + 0.9;
    } else {
      total -= 0.15; // a tie singes both; slightly bad when you chose the card
    }
  }
  let ev = total / FOE_POOL.length;
  if (card.kind === 'aegis') ev += me.life <= 10 ? 2.4 : 1.5;
  if (card.kind === 'secondwind') ev += me.hand.length <= 4 ? 1.7 : 0.7;
  ev -= card.cost * 0.32; // energy spent now is an Emberheart forgone later
  return ev;
}

// Softmax over expected value, plus an occasional blunder: sharp enough to punish careless
// play, loose enough that reading the tell beats it. Tuned by simulation (tests/rules.test.mjs):
// the rival wins about 63% against random play, and loses about 76% to a tell-reader.
export const AI_TEMPERATURE = 4.2;
export const AI_BLUNDER = 0.35;

export function aiChoose(state, sideKey) {
  const side = state[sideKey];
  const legal = legalPlays(side);
  if (legal.length === 0) throw new Error(`${sideKey} has no legal play`);
  if (state.rng() < AI_BLUNDER) return legal[Math.floor(state.rng() * legal.length)];
  const entries = legal.map((i) => ({
    value: i,
    weight: Math.exp(expectedValue(state, sideKey, side.hand[i]) / AI_TEMPERATURE),
  }));
  return pickWeighted(state.rng, entries);
}

export function randomChoose(state, sideKey) {
  const legal = legalPlays(state[sideKey]);
  return legal[Math.floor(state.rng() * legal.length)];
}

// A tell-reading player: counter the telegraphed strength band as cheaply as possible.
// Used by the screenshot scenes and as a simulation benchmark.
export function readerChoose(state) {
  const legal = legalPlays(state.player);
  let best = legal[0], bestScore = -Infinity;
  for (const i of legal) {
    const card = state.player.hand[i];
    let score = expectedValue(state, 'player', card);
    if (state.tell === 'dim' && card.value <= 5) score += 1.1; // don't waste a giant on a spark
    if (state.tell === 'bright' && card.kind === 'aegis') score += 1.2; // shield the big hit
    if (state.tell === 'bright' && card.value >= 7) score += 0.5;
    if (score > bestScore) { bestScore = score; best = i; }
  }
  return best;
}

// Play a whole game with two chooser functions; returns the finished state.
export function simulate(seed, playerChooser, rivalChooser) {
  const state = createGame(seed);
  let guard = 0;
  while (state.phase !== 'over') {
    if (++guard > 500) throw new Error('simulation did not terminate');
    if (rivalChooser) {
      // Re-commit the rival with the supplied strategy instead of the built-in one.
      state.rivalPick = rivalChooser(state, 'rival');
      state.tell = tellOf(state.rival.hand[state.rivalPick]);
    }
    resolveRound(state, playerChooser(state, 'player'));
    advanceRound(state);
  }
  return state;
}
