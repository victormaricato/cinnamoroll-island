// Retain the storage key used by v1.0 and v1.1 so existing players can continue.
export const SAVE_KEY = 'pip-cloudberry-v1';
export const QUESTS = [
  {
    name: 'Mocha',
    species: 'the café baker',
    color: '#a9714b',
    place: 'Café Meadow',
    title: 'A little sweetness',
    hint: 'Talk to Mocha by the café.',
    task: 'Find the Sugar Star in Mocha’s garden maze.',
    npc: [-9, 0, 7],
    star: [-22, 0, -12],
    lines: [
      'Oh, Cinnamoroll! The Star Festival lantern lost its five Sugar Stars.',
      'One landed in my garden maze. Follow the golden garden path. I’ll keep a cinnamon roll warm for you.',
    ],
  },
  {
    name: 'Milk',
    species: 'the pond dreamer',
    color: '#f4cbd5',
    place: 'Milk Pond',
    title: 'Ears on the breeze',
    hint: 'Meet Milk at the edge of Milk Pond.',
    task: 'Ride the updraft and glide with your ears to the cloud above Milk Pond.',
    npc: [12, 0, 12],
    star: [29, 10, 0],
    lines: [
      'The pond is wearing the sky today. Isn’t it lovely?',
      'Spread your long ears wide and hold Shift or Glide in the air! The sparkling breeze will lift you to that cloud.',
      'If you miss, just paddle to the shore and try again. There’s no hurry.',
    ],
  },
  {
    name: 'Chiffon',
    species: 'the songful puppy',
    color: '#f5ddbc',
    place: 'Whisper Waterfall',
    title: 'Behind the silver curtain',
    hint: 'Find Chiffon beside Whisper Waterfall.',
    task: 'Jump up the stepping stones behind the waterfall.',
    npc: [38, 0, -24],
    star: [46, 7, -36],
    lines: [
      'I heard a star singing behind the waterfall! Or maybe it was me.',
      'Hop along the peach stones. Tap Jump again in the air for a little ear-flutter. You’ve got this!',
    ],
  },
  {
    name: 'Espresso',
    species: 'the quiet stargazer',
    color: '#6b4634',
    place: 'Crystal Grotto',
    title: 'A light in the hush',
    hint: 'Meet Espresso at the grotto entrance.',
    task: 'Follow the glowing crystals into the grotto.',
    npc: [36, 0, -47],
    star: [28, 3, -56],
    lines: [
      'Hello, little cloud-puppy. Welcome to my quiet corner.',
      'The crystals remember where the star fell. Follow their glow. Even a small light can show the way.',
    ],
  },
  {
    name: 'Cappuccino',
    species: 'the trail painter',
    color: '#d2a172',
    place: 'Cinnamon Root Wall',
    title: 'The way up is together',
    hint: 'Meet Cappuccino at Cinnamon Root Wall.',
    task: 'Climb the spiral root steps. Glide to the last Sugar Star.',
    npc: [-22, 0, -40],
    star: [-50, 19, -56],
    lines: [
      'A big climb is just a lot of little steps, Cinnamoroll.',
      'Follow my spiral root trail to the top. Take a breath, then glide to the golden cloud.',
      'Bring all five stars to the summit lantern. We’ll meet you there.',
    ],
  },
];
export function freshState() {
  return {
    version: 1,
    started: true,
    talked: [false, false, false, false, false],
    stars: [false, false, false, false, false],
    glide: false,
    finale: false,
    position: { x: 0, y: 2, z: 16 },
    settings: { music: 0.35, fx: 0.65, quality: 'auto' },
  };
}
export function talkTo(s, i) {
  if (i < 0 || i > 4 || (i > 0 && !s.stars[i - 1])) return false;
  s.talked[i] = true;
  if (i === 1) s.glide = true;
  return true;
}
export function collectStar(s, i) {
  if (!s.talked[i] || s.stars[i]) return false;
  s.stars[i] = true;
  return true;
}
export function finishFestival(s) {
  if (!s.stars.every(Boolean)) return false;
  s.finale = true;
  return true;
}
export function currentQuest(s) {
  const i = s.stars.indexOf(false);
  return i < 0 ? 5 : i;
}
export function saveGame(s, storage) {
  try {
    storage ??= globalThis.localStorage;
    storage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function loadGame(storage) {
  try {
    storage ??= globalThis.localStorage;
    const s = JSON.parse(storage.getItem(SAVE_KEY));
    if (
      !s ||
      s.version !== 1 ||
      !['talked', 'stars'].every(
        (k) =>
          Array.isArray(s[k]) && s[k].length === 5 && s[k].every((v) => typeof v === 'boolean'),
      ) ||
      typeof s.finale !== 'boolean' ||
      !s.position ||
      !['x', 'y', 'z'].every(
        (k) => Number.isFinite(s.position[k]) && Math.abs(s.position[k]) < 1000,
      )
    )
      return null;
    if (
      s.stars.some((v, i) => v && (!s.talked[i] || (i > 0 && !s.stars[i - 1]))) ||
      (s.finale && !s.stars.every(Boolean))
    )
      return null;
    return {
      ...freshState(),
      ...s,
      glide: s.talked[1],
      settings: {
        music: Number.isFinite(s.settings?.music)
          ? Math.max(0, Math.min(1, s.settings.music))
          : 0.35,
        fx: Number.isFinite(s.settings?.fx) ? Math.max(0, Math.min(1, s.settings.fx)) : 0.65,
        quality: ['auto', 'ultra', 'high', 'low'].includes(s.settings?.quality)
          ? s.settings.quality
          : 'auto',
      },
    };
  } catch {
    return null;
  }
}

export function pondWaypoint(p) {
  if (p.y >= 16 || (p.y >= 9.5 && Math.hypot(p.x - 29, p.z) < 4)) return null;
  if (Math.hypot(p.x - 13, p.z - 6) < 3.6) return { x: 13, y: 16, z: 6, label: 'Ride the breeze' };
  if (p.y > 10) return null;
  return { x: 13, y: 2, z: 6, label: 'Ear-lift' };
}

export const MAZE_ROUTE = [
  [-16, 0],
  [-18, -7],
  [-18, -12],
  [-22, -12],
];
