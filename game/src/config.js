// Embermere data: spots, baits, species, gear and the day goal.
// Everything the ecology tables need lives here so world.js stays logic-only.

export const VIEW = { w: 1280, h: 720, waterY: 438 };

export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', x: 470, rx: 150, depth: 'shallow',
    hint: 'Warm shallows. Quick, small, honest fish.', color: '#7fd08a' },
  { id: 'shade', name: 'Dock Shade', key: '2', x: 770, rx: 140, depth: 'shade',
    hint: 'Cool shadow under the boards. Better after lamp-light.', color: '#8fb7ff' },
  { id: 'deep', name: 'Deep Channel', key: '3', x: 1085, rx: 150, depth: 'deep',
    hint: 'The old river bed. Long cast, heavy fish.', color: '#ffb35c' },
];

export const BAITS = [
  { id: 'crumb', name: 'Honey Crumb', hint: 'Steady bites, mostly small fish.' },
  { id: 'ember', name: 'Ember Lure', hint: 'Flashy. Predators and rare fish notice.' },
  { id: 'moth', name: 'Night Moth', hint: 'Quiet. Shade and dusk specialists.' },
];

// fight: dart = short lunges, bulldog = long sulks, eel = slack tricks,
// freight = slow unstoppable tow, thrash = violent head-shakes.
export const SPECIES = [
  { id: 'amberfin', name: 'Amberfin Minnow', spot: 'reeds', rarity: 'common',
    wMin: 0.2, wMax: 0.6, coins: 4, fight: 'dart', strength: 0.35,
    body: '#f2a541', belly: '#ffe3ae', fin: '#d97b2f', shape: 'minnow',
    flavor: 'Barely a mouthful, but it glows like a struck match.' },
  { id: 'reedghost', name: 'Reedghost Dace', spot: 'reeds', rarity: 'uncommon',
    wMin: 0.4, wMax: 1.1, coins: 9, fight: 'dart', strength: 0.55,
    body: '#b8c9a3', belly: '#eef3df', fin: '#7d9b6a', shape: 'dace',
    flavor: 'You see it twice before you ever feel it.' },
  { id: 'cinderwing', name: 'Cinderwing Carp', spot: 'reeds', rarity: 'rare',
    wMin: 1.8, wMax: 3.4, coins: 26, fight: 'bulldog', strength: 0.95,
    body: '#a8573a', belly: '#e8b07d', fin: '#6e3524', shape: 'carp',
    flavor: 'Old scarred wings, and a temper to match the burn.' },
  { id: 'duskveil', name: 'Duskveil Perch', spot: 'shade', rarity: 'common',
    wMin: 0.3, wMax: 0.9, coins: 6, fight: 'dart', strength: 0.45,
    body: '#5f7fa6', belly: '#cfe0f2', fin: '#e07a4a', shape: 'perch',
    flavor: 'It only bites once the dock lights come on.' },
  { id: 'lanternjaw', name: 'Lanternjaw Bream', spot: 'shade', rarity: 'uncommon',
    wMin: 0.9, wMax: 2.0, coins: 15, fight: 'thrash', strength: 0.75,
    body: '#7a6a9e', belly: '#d9cfee', fin: '#4c3f73', shape: 'bream',
    flavor: 'Whatever it swallowed, it is still burning in there.' },
  { id: 'nightglass', name: 'Nightglass Eel', spot: 'shade', rarity: 'rare',
    wMin: 1.2, wMax: 2.6, coins: 34, fight: 'eel', strength: 0.9,
    body: '#2e4a4f', belly: '#9fd8cf', fin: '#1c2f33', shape: 'eel',
    flavor: 'Slack means it is winning. Always.' },
  { id: 'emberback', name: 'Emberback Trout', spot: 'deep', rarity: 'uncommon',
    wMin: 1.0, wMax: 2.2, coins: 18, fight: 'bulldog', strength: 0.8,
    body: '#4f7d6b', belly: '#f4d9a0', fin: '#c4552d', shape: 'trout',
    flavor: 'Cool scales, warm spine — the river\u2019s last coal.' },
  { id: 'goldmaw', name: 'Goldmaw Pike', spot: 'deep', rarity: 'rare',
    wMin: 2.5, wMax: 4.8, coins: 40, fight: 'thrash', strength: 1.15,
    body: '#8a9a3c', belly: '#eef0c0', fin: '#d9a441', shape: 'pike',
    flavor: 'It hit the lure like an argument it planned to win.' },
  { id: 'lastlight', name: 'Lastlight Sturgeon', spot: 'deep', rarity: 'legendary',
    wMin: 6.0, wMax: 11.5, coins: 95, fight: 'freight', strength: 1.45,
    body: '#6b7280', belly: '#e5e0d0', fin: '#454b57', shape: 'sturgeon',
    flavor: 'The sun went down. This one did not get the message.' },
];

export const RARITY = {
  common: { label: 'Common', color: '#cfe3d0', weight: 62 },
  uncommon: { label: 'Uncommon', color: '#8fd0ff', weight: 27 },
  rare: { label: 'Rare', color: '#ffb35c', weight: 9 },
  legendary: { label: 'Legendary', color: '#ff7ad9', weight: 2 },
};

export const GEAR = [
  { id: 'rod', name: 'Long Ash Rod', cost: 35,
    effect: 'Casts farther and truer — the Deep Channel opens up.' },
  { id: 'reel', name: 'Brass Reel', cost: 30,
    effect: 'Smoother drag: tension climbs slower, green band widens.' },
  { id: 'line', name: 'Braided Line', cost: 40,
    effect: 'Far harder to snap when a big fish surges.' },
  { id: 'lamp', name: 'Ember Lamp', cost: 45,
    effect: 'Lights the shade: rare fish bite far more at dusk.' },
  { id: 'net', name: 'Wide Landing Net', cost: 55,
    effect: 'Saves the final surge — land fish that would tear free.' },
];

export function dayGoal(day) {
  return { fish: 5 + day, rare: 1, coins: 70 + day * 35 };
}

export const DAY_START = 6 * 60;    // 06:00 in minutes
export const DAY_END = 20 * 60 + 30; // last light 20:30
