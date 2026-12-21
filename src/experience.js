import { currentQuest, QUESTS } from './quests.js';
export const INTRO_CARDS = [
  {
    title: 'Uma noite para guardar no coração',
    text: 'Na Ilha Cloudberry, o Festival das Estrelas reúne os amigos sob uma lanterna que brilha lá no Cume.',
    art: 'festival',
  },
  {
    title: 'O vento fez uma travessura…',
    text: 'Uma brisa levou as cinco Estrelas de Açúcar para longe. Sem elas, a Lanterna do Festival não pode acender.',
    art: 'stars',
  },
  {
    title: 'Toda aventura começa com um olá',
    text: 'Mocha, Milk, Chiffon, Espresso e Cappuccino esperam por você. Siga a estrelinha até o café. Vamos trazer essa luz de volta?',
    art: 'friends',
  },
];
export function adventureSummary(state) {
  const count = state.stars.filter(Boolean).length,
    i = currentQuest(state);
  return `${state.finale ? 'Festival aceso · Explore à vontade' : i === 5 ? 'Próxima parada: Cume' : `Missão ${i + 1} de 5 · ${QUESTS[i].name}`} · ${count}/5 Estrelas de Açúcar`;
}
const HINTS = {
  move: 'Seu primeiro passo: use WASD ou as setas. No celular, mova o círculo à esquerda.',
  camera: 'Olhe ao redor: arraste a cena. A rodinha do mouse ou dois dedos aproximam a câmera.',
  jump: 'Um pulinho de cada vez: Espaço para pular. Aperte de novo no ar para flutuar. No celular, toque em Pular.',
  pause: 'Precisa de uma pausa? Esc ou o botão de pausa abre seu Diário. A aventura fica salva.',
  interact: 'Um amigo quer conversar! Aproxime-se e aperte E ou toque em Falar.',
  collect: 'Uma Estrela de Açúcar! Aproxime-se e aperte E ou toque em Pegar.',
  glide:
    'Suas orelhas sabem voar! Segure Shift ou Planar no ar. As correntes brilhantes ajudam você a subir.',
};
export function nextHint(state, { prompt = '' } = {}) {
  const seen = state.hints || [];
  const priority = prompt.includes('Recolher')
    ? 'collect'
    : prompt.includes('Falar')
      ? 'interact'
      : state.glide
        ? 'glide'
        : null;
  const id = [priority, 'move', 'camera', 'jump', 'pause'].find((id) => id && !seen.includes(id));
  return id ? { id, text: HINTS[id] } : null;
}
