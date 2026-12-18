// Rule tests for Ember Court — Lantern Duel. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDeck, makeCard, makeSpecial, powerOf, counters, SPECIALS } from '../game/src/cards.js';
import {
  createGame, resolveRound, advanceRound, legalPlays, aiChoose, randomChoose,
  readerChoose, simulate, tellOf, START_LIFE, HAND_SIZE, DAMAGE_CAP,
} from '../game/src/rules.js';
import { makeRng } from '../game/src/random.js';

// Build a controlled state: fixed hands, no surprises from the shuffle.
function rigged({ playerHand, rivalHand, playerEnergy = 6, rivalEnergy = 6, playerLife = START_LIFE, rivalLife = START_LIFE, playerShield = 0, rivalShield = 0 }) {
  const state = createGame(42);
  state.player.hand = playerHand;
  state.rival.hand = rivalHand;
  state.player.energy = playerEnergy;
  state.rival.energy = rivalEnergy;
  state.player.life = playerLife;
  state.rival.life = rivalLife;
  state.player.shield = playerShield;
  state.rival.shield = rivalShield;
  state.rivalPick = 0;
  state.tell = tellOf(rivalHand[0]);
  state.phase = 'choose';
  return state;
}

test('deck has 33 cards: 27 suit cards 1-9 plus 6 lantern specials', () => {
  const deck = buildDeck(makeRng(7));
  assert.equal(deck.length, 33);
  for (const suit of ['ember', 'tide', 'thorn']) {
    const values = deck.filter((c) => c.suit === suit).map((c) => c.value).sort((a, b) => a - b);
    assert.deepEqual(values, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }
  assert.equal(deck.filter((c) => c.suit === 'lantern').length, 6);
});

test('counter cycle: ember>thorn>tide>ember, +3 power, lantern neutral', () => {
  assert.equal(powerOf(makeCard('ember', 4), makeCard('thorn', 9)), 7);
  assert.equal(powerOf(makeCard('thorn', 4), makeCard('tide', 9)), 7);
  assert.equal(powerOf(makeCard('tide', 4), makeCard('ember', 9)), 7);
  assert.equal(powerOf(makeCard('ember', 4), makeCard('tide', 9)), 4);
  assert.equal(counters(makeCard('ember', 1), makeCard('ember', 9)), false);
  const aegis = makeSpecial(SPECIALS[0]);
  assert.equal(powerOf(aegis, makeCard('thorn', 1)), aegis.value);
  assert.equal(powerOf(makeCard('ember', 5), aegis), 5);
});

test('higher power deals the difference, capped', () => {
  const state = rigged({ playerHand: [makeCard('ember', 9)], rivalHand: [makeCard('thorn', 1)] });
  const r = resolveRound(state, 0);
  assert.equal(r.outcome, 'player');
  assert.equal(r.pPower, 12);
  assert.equal(r.rDamage, DAMAGE_CAP);
  assert.equal(state.rival.life, START_LIFE - DAMAGE_CAP);
  assert.equal(state.player.wins, 1);
});

test('a tie singes both duelists for 1', () => {
  const state = rigged({ playerHand: [makeCard('tide', 5)], rivalHand: [makeCard('tide', 5)] });
  const r = resolveRound(state, 0);
  assert.equal(r.outcome, 'tie');
  assert.equal(state.player.life, START_LIFE - 1);
  assert.equal(state.rival.life, START_LIFE - 1);
});

test('aegis lantern grants shield that absorbs the same round', () => {
  const aegis = makeSpecial(SPECIALS.find((s) => s.kind === 'aegis'));
  const state = rigged({ playerHand: [aegis], rivalHand: [makeCard('ember', 8)] });
  const r = resolveRound(state, 0);
  assert.equal(r.outcome, 'rival');
  assert.equal(r.pDamage, 4);
  assert.equal(r.pAbsorbed, 4);
  assert.equal(state.player.life, START_LIFE);
  assert.equal(state.player.shield, 1);
});

test('second wind draws 2 cards', () => {
  const wind = makeSpecial(SPECIALS.find((s) => s.kind === 'secondwind'));
  const state = rigged({
    playerHand: [wind, makeCard('ember', 2)],
    rivalHand: [makeCard('tide', 2)],
  });
  resolveRound(state, 0);
  assert.equal(state.player.hand.length, 3); // 1 left + 2 drawn
});

test('emberheart doubles winning damage', () => {
  const heart = makeSpecial(SPECIALS.find((s) => s.kind === 'emberheart'));
  const state = rigged({ playerHand: [heart], rivalHand: [makeCard('tide', 2)] });
  const r = resolveRound(state, 0);
  assert.equal(r.outcome, 'player');
  assert.equal(r.rDamage, 6); // (5-2) doubled
});

test('energy is paid, banks between rounds, and gates expensive cards', () => {
  const state = createGame(11);
  const legal = legalPlays(state.player);
  assert.ok(legal.length > 0);
  for (const i of legal) assert.ok(state.player.hand[i].cost <= state.player.energy);
  const cheap = legal.reduce((a, b) => (state.player.hand[a].cost <= state.player.hand[b].cost ? a : b));
  const before = state.player.energy;
  const cost = state.player.hand[cheap].cost;
  resolveRound(state, cheap);
  assert.equal(state.player.energy, before - cost);
  advanceRound(state);
  assert.ok(state.player.energy >= 3 && state.player.energy <= 6);
  assert.equal(state.player.hand.length, HAND_SIZE);
});

test('illegal plays are rejected', () => {
  const heart = makeSpecial(SPECIALS.find((s) => s.kind === 'emberheart')); // cost 4
  const state = rigged({ playerHand: [heart], rivalHand: [makeCard('tide', 2)], playerEnergy: 3 });
  assert.throws(() => resolveRound(state, 0), /illegal/);
});

test('tell bands follow the committed card value', () => {
  assert.equal(tellOf(makeCard('ember', 9)), 'bright');
  assert.equal(tellOf(makeCard('ember', 7)), 'bright');
  assert.equal(tellOf(makeCard('ember', 5)), 'steady');
  assert.equal(tellOf(makeCard('ember', 3)), 'dim');
});

test('AI always commits a legal, affordable card', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const state = createGame(seed);
    for (let round = 0; round < 12 && state.phase !== 'over'; round++) {
      const pick = aiChoose(state, 'rival');
      assert.ok(legalPlays(state.rival).includes(pick), `seed ${seed} round ${round}`);
      resolveRound(state, randomChoose(state, 'player'));
      advanceRound(state);
    }
  }
});

test('lethal damage ends the game with the right winner', () => {
  const state = rigged({
    playerHand: [makeCard('ember', 9)], rivalHand: [makeCard('thorn', 2)], rivalLife: 5,
  });
  resolveRound(state, 0);
  assert.equal(state.phase, 'over');
  assert.equal(state.winner, 'player');
});

test('every simulated game terminates with a decided winner', () => {
  for (let seed = 1; seed <= 120; seed++) {
    const end = simulate(seed, (s) => randomChoose(s, 'player'));
    assert.equal(end.phase, 'over');
    assert.ok(['player', 'rival', 'draw'].includes(end.winner));
    assert.ok(end.log.length >= 3 && end.log.length <= 40, `rounds ${end.log.length}`);
  }
});

test('same seed deals the same game', () => {
  const a = createGame(123);
  const b = createGame(123);
  assert.deepEqual(a.player.hand.map((c) => c.name), b.player.hand.map((c) => c.name));
  assert.deepEqual(a.rival.hand.map((c) => c.name), b.rival.hand.map((c) => c.name));
});

test('balance: random player vs AI stays in a sane band', () => {
  let aiWins = 0, draws = 0;
  const games = 300;
  for (let seed = 1000; seed < 1000 + games; seed++) {
    const end = simulate(seed, (s) => randomChoose(s, 'player'));
    if (end.winner === 'rival') aiWins++;
    else if (end.winner === 'draw') draws++;
  }
  const rate = aiWins / games;
  console.log(`AI win rate vs random player: ${(rate * 100).toFixed(1)}% (draws ${draws}/${games})`);
  assert.ok(rate > 0.35 && rate < 0.85, `AI win rate ${rate}`);
});

test('balance: tell-reading player beats the AI more often than random play', () => {
  let readerWins = 0, randomWins = 0;
  const games = 300;
  for (let seed = 2000; seed < 2000 + games; seed++) {
    if (simulate(seed, (s) => readerChoose(s)).winner === 'player') readerWins++;
    if (simulate(seed, (s) => randomChoose(s, 'player')).winner === 'player') randomWins++;
  }
  console.log(`reader wins ${readerWins}/${games}, random wins ${randomWins}/${games}`);
  assert.ok(readerWins > randomWins);
});
