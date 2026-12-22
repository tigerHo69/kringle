// The workshop's stock. Adding a present is one entry here:
//   name: { emoji, points, says: [one or more replies] }
// The name is the URL, so use lowercase letters and hyphens.
export const PRESENTS = {
  milk: {
    emoji: '🥛',
    points: 5,
    says: [
      'Santa drank it. Whole milk, good choice.',
      'Still cold. You have done this before.',
      'Rudolph got there first. Sorry about the carpet.',
    ],
  },
  cookies: {
    emoji: '🍪',
    points: 10,
    says: [
      'Only crumbs were found at the scene.',
      'Santa accepts cookies. All of them. He never reads the banner.',
      'Two for you, ten for quality control.',
    ],
  },
  carrots: {
    emoji: '🥕',
    points: 8,
    says: ['Nine reindeer, one carrot. You have started something.', 'Prancer says thank you. Vixen says "is that it?"'],
  },
  socks: {
    emoji: '🧦',
    points: 1,
    says: [
      'Socks again. Grandma strikes twice.',
      'One left sock. The right one ships in January.',
      'You are now old enough to be happy about this.',
    ],
  },
  sweater: {
    emoji: '🧶',
    points: 2,
    says: ['It lights up. It plays music. It cannot be turned off.', 'Hand-knitted, three sizes too big, and you will wear it to dinner.'],
  },
  train: {
    emoji: '🚂',
    points: 5,
    says: ['Choo choo! Batteries not included. Batteries are never included.', 'Dad is "just testing it". He has been testing it for four hours.'],
  },
  bicycle: {
    emoji: '🚲',
    points: 5,
    says: ['Badly wrapped. You knew what it was from across the street.'],
  },
  puppy: {
    emoji: '🐶',
    points: 10,
    says: ['A puppy is for life, not just for one API call.', 'He has already eaten the wrapping paper.'],
  },
  book: {
    emoji: '📚',
    points: 6,
    says: ['It will look wonderful in the pile with the others.', 'The elves read it first. No spoilers, but they cried.'],
  },
  fruitcake: {
    emoji: '🍰',
    points: 0,
    says: ['This is the same fruitcake as last year. It is always the same fruitcake.', 'Suitable for eating, or for propping open a door.'],
  },
  'snow-globe': {
    emoji: '🔮',
    points: 4,
    says: ['Please stop shaking it. There are people living in there.'],
  },
  coal: {
    emoji: '🪨',
    points: -10,
    says: [
      'You asked for coal? Santa has never been so confused.',
      'Technically a diamond. Just needs a little time and pressure.',
      'Locally sourced, artisanal, and entirely deserved.',
    ],
  },
};

export const REINDEER = {
  dasher: 'Already left. Did not wait for the sleigh.',
  dancer: 'Rehearsing on your roof. Apologies for the noise.',
  prancer: 'Hair done, hooves polished, ready for his close-up.',
  vixen: 'Has seen the list. Is not saying anything. Is smiling.',
  comet: 'Orbiting. Back in roughly 76 years.',
  cupid: 'On loan from February. Overtime rates apply.',
  donner: 'Rumbling. It might be thunder, it might be the carrots.',
  blitzen: 'Fully charged.',
  rudolph: 'Nose at 100% brightness. Fog is no obstacle.',
};

export const NICE_REASONS = [
  'You always return the shopping trolley.',
  'You let someone merge in traffic. Twice.',
  'You wrote a commit message longer than "fix".',
  'You laughed at Santa\'s joke. Nobody laughs at Santa\'s joke.',
  'You put the empty milk carton in the bin, not back in the fridge.',
];

export const NAUGHTY_REASONS = [
  'You put the empty milk carton back in the fridge.',
  'You shook the presents. All of them.',
  'You pushed to production on a Friday.',
  'You ate the chocolate from day 24. It was the 3rd.',
  'You said "reply all" was an accident. It was not.',
];
