// Screenshot scenes (?shot=start|play|end): each is reached by playing the real rules,
// never by faking a state, so the pictures show exactly what a player would see.

import { createGame, resolveRound, advanceRound, readerChoose, simulate } from './rules.js';
import { makeCard } from './cards.js';

export function titleSamples() {
  // Ember 7, Thorn 6, Tide 8 left to right: each arrow points at the suit it counters.
  return [makeCard('ember', 7), makeCard('thorn', 6), makeCard('tide', 8)];
}

// A mid-duel table: four real rounds in, life and score already moved, tell showing.
export function playScene(seed) {
  const state = createGame(seed);
  for (let i = 0; i < 4 && state.phase !== 'over'; i++) {
    resolveRound(state, readerChoose(state));
    advanceRound(state);
  }
  return { state, selected: state.phase === 'choose' ? readerChoose(state) : -1 };
}

// A finished duel the player won: search nearby seeds for a genuine victory under the rules.
export function endScene(seed) {
  for (let offset = 0; offset < 400; offset++) {
    const state = simulate(seed + offset, (s) => readerChoose(s));
    if (state.winner === 'player') return { state, selected: -1 };
  }
  const state = simulate(seed, (s) => readerChoose(s));
  return { state, selected: -1 };
}

export function shotScene(name, seed) {
  if (name === 'play') return { screen: 'table', ...playScene(seed) };
  if (name === 'end') return { screen: 'table', ...endScene(seed) };
  return { screen: 'title', state: null, selected: -1 };
}
