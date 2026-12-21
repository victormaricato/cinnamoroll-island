import { QUESTS, currentQuest } from './quests.js';
import { nextHint } from './experience.js';
const $ = (s) => document.querySelector(s);
const PLACES = {
  'Campo do Café': 'Um começo com cheiro de carinho',
  'Lago do Leite': 'Onde o céu descansa',
  'Cachoeira Sussurro': 'A água também sabe cantar',
  'Gruta de Cristal': 'Pequenas luzes, grandes descobertas',
  'Raiz de Canela': 'Cada passo leva mais alto',
  Cume: 'Um céu inteiro para compartilhar',
};
export class UI {
  constructor() {
    this.toastTime = 0;
    this.lastLocation = '';
    this.locationTime = 0;
    this.hintDelay = 0;
  }
  refresh(state) {
    const i = currentQuest(state),
      q = QUESTS[i],
      count = state.stars.filter(Boolean).length;
    $('#star-count').innerHTML =
      `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="currentColor"/></svg> ${count}/5`;
    $('#star-count').setAttribute('aria-label', `${count} de 5 Estrelas de Açúcar`);
    $('#mission-label').textContent = state.finale
      ? 'Festival das Estrelas'
      : q
        ? `Missão ${i + 1} de 5`
        : 'Rumo ao Cume';
    $('#quest-title').textContent = state.finale
      ? 'A ilha é sua'
      : q
        ? q.title
        : 'Uma lanterna, cinco estrelas';
    $('#quest-hint').textContent = state.finale
      ? 'Explore, descanse e visite seus amigos.'
      : q
        ? state.talked[i]
          ? q.task
          : q.hint
        : 'Leve as cinco Estrelas de Açúcar à Lanterna do Festival, no Cume.';
    $('#quest-progress').innerHTML = state.stars
      .map(
        (v, i) =>
          `<span class="${v ? 'done' : ''}" aria-label="Estrela ${i + 1}: ${v ? 'recuperada' : 'por encontrar'}">${v ? '★' : '☆'}</span>`,
      )
      .join('');
    $('#touch-glide').style.opacity = state.glide ? '1' : '.55';
  }
  bindHints(state, save) {
    this.state = state;
    this.save = save;
    this.showHint();
    $('#dismiss-hint').onclick = () => {
      if (this.hint) {
        state.hints.push(this.hint.id);
        this.save();
      }
      this.hint = null;
      $('#hint').hidden = true;
      this.hintDelay = 9;
    };
  }
  showHint() {
    if (!this.state) return;
    this.hint = nextHint(this.state, { prompt: this.promptText });
    $('#hint').hidden = !this.hint;
    if (this.hint) $('#hint-text').textContent = this.hint.text;
    this.syncNotices();
  }
  toast(text) {
    $('#toast').textContent = text;
    $('#toast').classList.add('visible');
    this.toastTime = 3.5;
    this.syncNotices();
  }
  update(dt) {
    this.toastTime -= dt;
    if (this.toastTime <= 0) $('#toast').classList.remove('visible');
    this.locationTime -= dt;
    if (this.locationTime <= 0) $('#location').classList.remove('visible');
    if (this.hintDelay > 0) {
      this.hintDelay -= dt;
      if (this.hintDelay <= 0) this.showHint();
    }
    this.syncNotices();
  }
  location(text) {
    if (this.lastLocation === text) return;
    this.lastLocation = text;
    $('#location').textContent = `${text} — ${PLACES[text] || ''}`;
    $('#location').classList.add('visible');
    this.locationTime = 5;
    this.syncNotices();
  }
  syncNotices() {
    $('#location').hidden = this.toastTime > 0;
    $('#hint').hidden =
      !this.hint || this.hintDelay > 0 || this.toastTime > 0 || this.locationTime > 0;
  }
  showPlay(touch) {
    $('#title').hidden = true;
    $('#hud').hidden = false;
    $('#touch-controls').hidden = !touch;
  }
  prompt(text) {
    $('#prompt').textContent = text;
    const changed = this.promptText !== text;
    this.promptText = text;
    $('#touch-interact').textContent = text.includes('Recolher')
      ? 'Pegar'
      : text.includes('Lanterna')
        ? 'Acender'
        : 'Falar';
    if (changed && text && this.hintDelay <= 0) this.showHint();
  }
  compass(p, target, yaw, label) {
    const dx = target.x - p.x,
      dz = target.z - p.z,
      angle = Math.atan2(dx, -dz) + yaw;
    $('#compass-arrow').style.transform = `rotate(${angle}rad)`;
    $('#compass-text').textContent = `${label} · ${Math.round(Math.hypot(dx, dz))} m`;
  }
}
