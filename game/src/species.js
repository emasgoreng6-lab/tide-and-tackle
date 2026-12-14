// The fourteen fish of Tide & Tackle. Every species is drawn from these
// numbers alone: body shape, colours and pattern, so the catch card, the
// underwater silhouettes and the collection log all agree with each other.

export const RARITIES = [
  { id: 'common', label: 'Common', color: '#9fd8c9', weight: 130 },
  { id: 'uncommon', label: 'Uncommon', color: '#7ec8f7', weight: 42 },
  { id: 'rare', label: 'Rare', color: '#c39bf5', weight: 15 },
  { id: 'epic', label: 'Epic', color: '#ffb35c', weight: 4.5 },
  { id: 'legendary', label: 'Legendary', color: '#ff7d9c', weight: 1.2 },
];

// shape: 0 slim, 1 round, 2 long, 3 deep-bellied. pattern: plain | stripes |
// bands | spots | glow. strength drives the reel fight (0..1).
export const SPECIES = [
  { id: 'sunny-perch', name: 'Sunny Perch', rarity: 0, shape: 1, pattern: 'bands',
    body: '#f2c14e', belly: '#fdeec3', fin: '#e07b39', mark: '#b85c28',
    sizeCm: [14, 30], coins: 9, xp: 6, strength: 0.18,
    fact: 'Perch flash their stripes to talk to the school.' },
  { id: 'mud-minnow', name: 'Mud Minnow', rarity: 0, shape: 0, pattern: 'plain',
    body: '#a8a29a', belly: '#e8e2d4', fin: '#8a8478', mark: '#6e685c',
    sizeCm: [8, 16], coins: 5, xp: 4, strength: 0.1,
    fact: 'A minnow can taste the water with its whole body.' },
  { id: 'reed-carp', name: 'Reed Carp', rarity: 0, shape: 3, pattern: 'spots',
    body: '#b08954', belly: '#ecd9b0', fin: '#8a6a3c', mark: '#7a5c30',
    sizeCm: [26, 55], coins: 14, xp: 8, strength: 0.3,
    fact: 'Carp remember feeding spots for years.' },
  { id: 'pebble-dace', name: 'Pebble Dace', rarity: 0, shape: 0, pattern: 'spots',
    body: '#8fb8a8', belly: '#e2f2e4', fin: '#5f9684', mark: '#3f7260',
    sizeCm: [12, 24], coins: 8, xp: 5, strength: 0.15,
    fact: 'Dace leap clean out of the water for mayflies.' },
  { id: 'copper-chub', name: 'Copper Chub', rarity: 1, shape: 1, pattern: 'plain',
    body: '#c97b4a', belly: '#f6ddba', fin: '#a35a30', mark: '#7e4522',
    sizeCm: [22, 42], coins: 24, xp: 14, strength: 0.38,
    fact: 'Chub build little gravel nests in the shallows.' },
  { id: 'moonlit-mullet', name: 'Moonlit Mullet', rarity: 1, shape: 0, pattern: 'stripes',
    body: '#b9c9d6', belly: '#f2f7fa', fin: '#7d97ab', mark: '#5b7a92',
    sizeCm: [28, 50], coins: 30, xp: 16, strength: 0.44,
    fact: 'Mullet jump in silver arcs at first light.' },
  { id: 'willow-pike', name: 'Willow Pike', rarity: 1, shape: 2, pattern: 'spots',
    body: '#5e8f5a', belly: '#dfecc8', fin: '#446b42', mark: '#d8e8a8',
    sizeCm: [45, 85], coins: 38, xp: 20, strength: 0.55,
    fact: 'A pike can strike faster than you can blink.' },
  { id: 'aurora-trout', name: 'Aurora Trout', rarity: 2, shape: 0, pattern: 'spots',
    body: '#4fae9b', belly: '#f3d9c8', fin: '#e88ca0', mark: '#2e7d6e',
    sizeCm: [30, 58], coins: 68, xp: 34, strength: 0.62,
    fact: 'Its flank shimmers green, pink and violet at once.' },
  { id: 'velvet-catfish', name: 'Velvet Catfish', rarity: 2, shape: 3, pattern: 'plain',
    body: '#5a5f8e', belly: '#c9cbe4', fin: '#42466e', mark: '#343856',
    sizeCm: [40, 80], coins: 78, xp: 38, strength: 0.68,
    fact: 'Whiskers let it hunt in total darkness.' },
  { id: 'coral-snapper', name: 'Coral Snapper', rarity: 2, shape: 1, pattern: 'bands',
    body: '#f0806c', belly: '#ffe3d3', fin: '#d95f4b', mark: '#b54434',
    sizeCm: [32, 60], coins: 84, xp: 40, strength: 0.66,
    fact: 'Snappers snap their jaws to warn off rivals.' },
  { id: 'storm-sturgeon', name: 'Storm Sturgeon', rarity: 3, shape: 2, pattern: 'bands',
    body: '#6b7f96', belly: '#d5dde6', fin: '#4c5e73', mark: '#39495c',
    sizeCm: [90, 160], coins: 165, xp: 80, strength: 0.84,
    fact: 'Sturgeon wear armour older than the dinosaurs.' },
  { id: 'golden-arowana', name: 'Golden Arowana', rarity: 3, shape: 2, pattern: 'spots',
    body: '#e8b23e', belly: '#fdf0c0', fin: '#c98f22', mark: '#a87414',
    sizeCm: [55, 95], coins: 190, xp: 92, strength: 0.8,
    fact: 'It can leap a metre to snatch insects mid-air.' },
  { id: 'celestial-koi', name: 'Celestial Koi', rarity: 4, shape: 1, pattern: 'spots',
    body: '#f6f1e7', belly: '#ffffff', fin: '#e8ddc9', mark: '#e2543e',
    sizeCm: [45, 80], coins: 380, xp: 180, strength: 0.9,
    fact: 'Old dock tales say it grants one quiet wish.' },
  { id: 'abyss-lantern', name: 'Abyss Lanternfish', rarity: 4, shape: 3, pattern: 'glow',
    body: '#2e3a5c', belly: '#7d8fc4', fin: '#1f2947', mark: '#9fe8ff',
    sizeCm: [35, 65], coins: 420, xp: 200, strength: 0.94,
    fact: 'Its lantern glows only when the sky turns violet.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

/**
 * Pick the species that takes the bait. Casting farther, fishing at dusk and
 * better bait all push the table toward the rare end.
 * luck: 0..1 from upgrades. distFrac: 0 near the dock, 1 at max range.
 */
export function rollSpecies(rng, luck, distFrac, dayT) {
  const boost = 1 + luck * 0.9 + distFrac * 0.55 + (dayT > 0.78 ? 0.3 : 0);
  const weights = RARITIES.map((r, i) => r.weight * Math.pow(boost, i * 0.7));
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  let rarity = 0;
  while (rarity < weights.length - 1 && roll > weights[rarity]) {
    roll -= weights[rarity];
    rarity++;
  }
  const pool = SPECIES.filter((s) => s.rarity === rarity);
  return pool[Math.floor(rng() * pool.length)];
}

/** Roll size, weight and payout for one caught fish of this species. */
export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 0.8); // big ones are rarer than small ones
  const sizeCm = Math.round((species.sizeCm[0] + (species.sizeCm[1] - species.sizeCm[0]) * t) * 10) / 10;
  const kg = Math.round(Math.pow(sizeCm / 100, 3) * 11 * (0.85 + rng() * 0.4) * 100) / 100;
  const sizeBonus = 0.7 + t * 0.9;
  return {
    species,
    sizeCm,
    kg,
    coins: Math.max(2, Math.round(species.coins * sizeBonus)),
    xp: Math.round(species.xp * (0.8 + t * 0.5)),
    trophy: t > 0.86,
  };
}
