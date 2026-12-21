// Retain the storage key used by v1.0 and v1.1 so existing players can continue.
export const SAVE_KEY = 'pip-cloudberry-v1';
export const QUESTS = [
  {
    name: 'Mocha',
    species: 'o padeiro do café',
    color: '#a9714b',
    place: 'Campo do Café',
    title: 'Um pouquinho de doçura',
    hint: 'Converse com Mocha perto do café.',
    task: 'Encontre a Estrela de Açúcar no labirinto do jardim do Mocha.',
    npc: [-9, 0, 7],
    star: [-22, 0, -12],
    lines: [
      'Cinnamoroll, que bom que você chegou! A Lanterna do Festival perdeu suas cinco Estrelas de Açúcar.',
      'Uma caiu no meu labirinto! Siga o caminho dourado entre as flores. Vou guardar um pãozinho de canela quentinho para você.',
    ],
  },
  {
    name: 'Milk',
    species: 'a sonhadora do lago',
    color: '#f4cbd5',
    place: 'Lago do Leite',
    title: 'Orelhas ao vento',
    hint: 'Encontre Milk na margem do Lago do Leite.',
    task: 'Pegue a corrente de ar e plane com suas orelhas até a nuvem sobre o Lago do Leite.',
    npc: [12, 0, 12],
    star: [29, 10, 0],
    lines: [
      'Hoje o lago vestiu o céu... Você também viu? Dá vontade de sonhar de olhos abertos!',
      'Abra bem as orelhas e segure Shift ou Planar no ar! Aquela brisa brilhante vai levar você até a nuvem.',
      'Se cair na água, nade até a margem e tente de novo. As nuvens sabem esperar.',
    ],
  },
  {
    name: 'Chiffon',
    species: 'a cantora da cachoeira',
    color: '#f5ddbc',
    place: 'Cachoeira Sussurro',
    title: 'Atrás da cortina prateada',
    hint: 'Encontre Chiffon ao lado da Cachoeira Sussurro.',
    task: 'Pule pelas pedras cor de pêssego atrás da cachoeira.',
    npc: [38, 0, -24],
    star: [46, 7, -36],
    lines: [
      'Ouvi uma estrela cantando atrás da cachoeira! Ou será que era o meu eco? Vamos descobrir!',
      'Pule pelas pedras cor de pêssego. Aperte Pular outra vez no ar para bater as orelhas e flutuar. Você consegue!',
    ],
  },
  {
    name: 'Espresso',
    species: 'o estudioso da gruta',
    color: '#6b4634',
    place: 'Gruta de Cristal',
    title: 'Uma luz no silêncio',
    hint: 'Encontre Espresso na entrada da Gruta de Cristal.',
    task: 'Siga os cristais luminosos para dentro da gruta.',
    npc: [36, 0, -47],
    star: [28, 3, -56],
    lines: [
      'Olá, Cinnamoroll. Entre com calma. Aqui até os pensamentos fazem menos barulho.',
      'Os cristais guardaram o brilho da estrela que caiu. Siga a luz deles. Às vezes, uma luz pequenina já mostra o caminho inteiro.',
    ],
  },
  {
    name: 'Cappuccino',
    species: 'o pintor da raiz',
    color: '#d2a172',
    place: 'Raiz de Canela',
    title: 'Juntos até o céu',
    hint: 'Encontre Cappuccino na Raiz de Canela.',
    task: 'Suba os degraus da raiz em espiral. Plane até a última Estrela de Açúcar.',
    npc: [-22, 0, -40],
    star: [-50, 19, -56],
    lines: [
      'Sabe, Cinnamoroll? Toda grande subida começa com um passinho. Eu pintei a trilha para você!',
      'Siga a raiz em espiral até o alto. Respire fundo e plane até a nuvem dourada. A vista vale cada passinho.',
      'Leve as cinco estrelas à Lanterna do Festival, lá no Cume. Vamos encontrar você para iluminar a noite juntos!',
    ],
  },
];
export function freshState() {
  return {
    version: 1,
    started: true,
    introSeen: false,
    hints: [],
    talked: [false, false, false, false, false],
    stars: [false, false, false, false, false],
    glide: false,
    finale: false,
    position: { x: 0, y: 2, z: 16 },
    settings: {
      music: 0.35,
      fx: 0.65,
      quality: 'auto',
      sensitivity: 1,
      invert: false,
      reducedMotion: false,
      vibration: true,
    },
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
      introSeen: s.introSeen === undefined ? true : s.introSeen === true,
      hints: Array.isArray(s.hints)
        ? [
            ...new Set(
              s.hints.filter(
                (hint) => typeof hint === 'string' && /^[a-z][a-z-]{0,31}$/.test(hint),
              ),
            ),
          ].slice(0, 32)
        : [],
      settings: {
        sensitivity: Number.isFinite(s.settings?.sensitivity)
          ? Math.max(0.4, Math.min(2, s.settings.sensitivity))
          : 1,
        invert: s.settings?.invert === true,
        reducedMotion: s.settings?.reducedMotion === true,
        vibration: typeof s.settings?.vibration === 'boolean' ? s.settings.vibration : true,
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
  if (Math.hypot(p.x - 13, p.z - 6) < 3.6) return { x: 13, y: 16, z: 6, label: 'Suba com a brisa' };
  if (p.y > 10) return null;
  return { x: 13, y: 2, z: 6, label: 'Corrente de ar' };
}

export const MAZE_ROUTE = [
  [-16, 0],
  [-18, -7],
  [-18, -12],
  [-22, -12],
];
