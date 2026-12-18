// The deck of Ember Court: three suits in a counter cycle, values 1-9, plus lantern specials.
// Ember burns Thorn, Thorn drinks Tide, Tide drowns Ember. A countering suit gains +3 power.

import { shuffle } from './random.js';

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', beats: 'thorn', color: '#e8572a', dark: '#8f2d12', pale: '#ffe3d3' },
  tide: { id: 'tide', name: 'Tide', beats: 'ember', color: '#2277c8', dark: '#124a80', pale: '#d9ecff' },
  thorn: { id: 'thorn', name: 'Thorn', beats: 'tide', color: '#2e9e57', dark: '#17603a', pale: '#dcf5e3' },
  lantern: { id: 'lantern', name: 'Lantern', beats: null, color: '#c9920e', dark: '#7a5806', pale: '#fff0c9' },
};

export const COUNTER_BONUS = 3;

const RANK_NAMES = {
  1: 'Spark', 2: 'Kindling', 3: 'Cinder', 4: 'Flame', 5: 'Blaze',
  6: 'Pyre', 7: 'Inferno', 8: 'Wildfire', 9: 'Sunheart',
};
const SUIT_TITLES = {
  ember: ['Ember', 'Ember', 'Ember', 'Ember', 'Ember', 'Ember', 'Ember', 'Ember', 'Ember'],
  tide: ['Droplet', 'Ripple', 'Stream', 'Current', 'Wave', 'Surge', 'Breaker', 'Maelstrom', 'Deepheart'],
  thorn: ['Seedling', 'Sprout', 'Briar', 'Vine', 'Thicket', 'Bramble', 'Ironwood', 'Oldgrowth', 'Worldroot'],
};

export function costOf(value) {
  if (value <= 3) return 1;
  if (value <= 6) return 2;
  return 3;
}

export const SPECIALS = [
  {
    kind: 'aegis', name: 'Aegis Lantern', value: 4, cost: 2, copies: 2,
    effect: 'Gain 5 shield', blurb: 'A paper lantern that drinks the blow.',
  },
  {
    kind: 'secondwind', name: 'Second Wind', value: 3, cost: 2, copies: 2,
    effect: 'Draw 2 cards', blurb: 'The court exhales; new cards drift in.',
  },
  {
    kind: 'emberheart', name: 'Emberheart', value: 5, cost: 4, copies: 2,
    effect: 'Win: double damage', blurb: 'Bank your energy, then burn twice as bright.',
  },
];

let nextId = 1;
export function makeCard(suit, value) {
  const title = suit === 'ember' ? RANK_NAMES[value] : SUIT_TITLES[suit][value - 1];
  return {
    id: nextId++, suit, value, cost: costOf(value), kind: 'suit',
    name: `${title} of ${SUITS[suit].name}`, effect: counterText(suit),
  };
}

export function makeSpecial(def) {
  return {
    id: nextId++, suit: 'lantern', value: def.value, cost: def.cost, kind: def.kind,
    name: def.name, effect: def.effect, blurb: def.blurb,
  };
}

export function counterText(suit) {
  const beats = SUITS[suit].beats;
  return beats ? `+${COUNTER_BONUS} vs ${SUITS[beats].name}` : 'No counter';
}

// One duelist's deck: 27 suit cards (3 suits x 1-9) + 6 lantern specials = 33 cards.
export function buildDeck(rng) {
  const cards = [];
  for (const suit of ['ember', 'tide', 'thorn']) {
    for (let value = 1; value <= 9; value++) cards.push(makeCard(suit, value));
  }
  for (const def of SPECIALS) {
    for (let i = 0; i < def.copies; i++) cards.push(makeSpecial(def));
  }
  return shuffle(rng, cards);
}

// Effective power of `card` duelling `foeCard`: face value plus the counter bonus.
export function powerOf(card, foeCard) {
  const bonus = SUITS[card.suit].beats === foeCard.suit ? COUNTER_BONUS : 0;
  return card.value + bonus;
}

export function counters(card, foeCard) {
  return SUITS[card.suit].beats === foeCard.suit;
}
