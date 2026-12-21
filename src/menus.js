import { QUESTS, currentQuest } from './quests.js';
import { adventureSummary, INTRO_CARDS } from './experience.js';
import { portrait, vignette } from './portraits.js';
const $ = (s) => document.querySelector(s);
export class Menus {
  constructor({ getState, start, setPaused, save, audio, clear, exit }) {
    Object.assign(this, { getState, start, setPaused, save, audio, clear, exit });
    this.stack = [];
    this.introIndex = 0;
    document
      .querySelectorAll('[data-portrait]')
      .forEach((el) => (el.innerHTML = portrait(Number(el.dataset.portrait))));
    document
      .querySelectorAll('[data-open]')
      .forEach((el) => (el.onclick = () => this.open(el.dataset.open)));
    document.querySelectorAll('[data-close]').forEach((el) => (el.onclick = () => this.close()));
    document
      .querySelectorAll('[data-tab]')
      .forEach((el) => (el.onclick = () => this.tab(el.dataset.tab)));
    $('.guide-done').onclick = () => {
      this.close();
      if (!this.getState().playing && !this.active) this.begin();
    };
    $('#intro-next').onclick = () => {
      if (++this.introIndex === INTRO_CARDS.length) this.finishIntro();
      else this.drawIntro();
    };
    $('#intro-skip').onclick = () => this.finishIntro();
    $('#exit-title').onclick = () => {
      this.closeAll();
      exit();
      this.updateTitle();
    };
    document.addEventListener(
      'keydown',
      (e) => {
        if (!this.stack.length) return;
        const tabs = [...document.querySelectorAll('[data-tab]')];
        const tabIndex = tabs.indexOf(e.target);
        if (tabIndex >= 0 && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.code)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const index =
            e.code === 'Home'
              ? 0
              : e.code === 'End'
                ? tabs.length - 1
                : (tabIndex + (e.code === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          this.tab(tabs[index].dataset.tab);
          tabs[index].focus();
          return;
        }
        if (e.code === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!['intro', 'finale'].includes(this.stack.at(-1).id)) this.close();
        }
        if (e.code === 'Tab') {
          const panel = $('#' + this.stack.at(-1).id);
          const elements = [...panel.querySelectorAll('button,input,select,[tabindex="0"]')].filter(
            (el) => !el.disabled && el.getClientRects().length,
          );
          const first = elements[0],
            last = elements.at(-1);
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      },
      true,
    );
    this.updateTitle();
  }
  get active() {
    return this.stack.length > 0;
  }
  updateTitle() {
    const s = this.getState();
    $('#start').textContent = s.saved ? 'Continuar' : 'Jogar';
    $('#saved-summary').textContent = s.saved ? adventureSummary(s.state) : '';
    $('#saved-summary').hidden = !s.saved;
  }
  open(id) {
    if (id === 'settings') {
      this.open('pause');
      this.tab('settings');
      return;
    }
    if (this.stack.at(-1)?.id === id) return;
    const previous = this.stack.at(-1);
    if (previous) $('#' + previous.id).hidden = true;
    this.stack.push({ id, focus: document.activeElement });
    if (this.getState().playing) this.setPaused(true);
    this.clear();
    if (id === 'pause') {
      this.journal();
      this.tab('journal');
      this.settings();
    }
    $('#' + id).hidden = false;
    if (id === 'help') $('#help').setAttribute('aria-label', 'Como jogar');
    this.syncInert();
    $('#' + id)
      .querySelector('button')
      ?.focus();
    this.audio.sfx('dialogue');
  }
  close() {
    const old = this.stack.pop();
    if (!old) return;
    $('#' + old.id).hidden = true;
    const parent = this.stack.at(-1);
    if (parent) $('#' + parent.id).hidden = false;
    else if (this.getState().playing) this.setPaused(false);
    this.syncInert();
    this.clear();
    old.focus?.focus();
  }
  closeAll() {
    while (this.stack.length) this.close();
  }
  syncInert() {
    const active = this.stack.at(-1)?.id;
    for (const id of [
      'world',
      'title',
      'hud',
      'touch-controls',
      'dialogue',
      'finale',
      'pause',
      'help',
      'credits',
      'intro',
    ]) {
      const el = $('#' + id);
      if (el) el.inert = Boolean(active && id !== active);
    }
  }
  begin() {
    if (!this.getState().state.introSeen) {
      this.introIndex = 0;
      this.open('intro');
      this.drawIntro();
    } else this.start();
  }
  drawIntro() {
    const card = INTRO_CARDS[this.introIndex];
    $('#intro-count').textContent = `${this.introIndex + 1} / ${INTRO_CARDS.length}`;
    $('#intro-title').textContent = card.title;
    $('#intro-text').textContent = card.text;
    $('#intro-art').innerHTML = vignette(card.art);
    $('#intro-next').textContent = this.introIndex === 2 ? 'Vamos jogar' : 'Continuar';
  }
  finishIntro() {
    this.getState().state.introSeen = true;
    this.save();
    this.closeAll();
    this.start();
  }
  tab(name) {
    if (name === 'help') {
      this.open('help');
      return;
    }
    for (const tab of document.querySelectorAll('[data-tab]')) {
      tab.setAttribute('aria-selected', String(tab.dataset.tab === name));
      tab.classList.toggle('active', tab.dataset.tab === name);
      tab.tabIndex = tab.dataset.tab === name ? 0 : -1;
    }
    $('#journal-panel').hidden = name !== 'journal';
    $('#settings-panel').hidden = name !== 'settings';
  }
  settings() {
    const s = this.getState().state.settings;
    const playing = this.getState().playing;
    $('#recover').hidden = !playing;
    $('#reset').hidden = !playing;
    $('#exit-title').hidden = !playing;
    $('#resume').textContent = playing ? 'Continuar' : 'Voltar ao título';
    for (const id of ['music', 'fx', 'quality', 'sensitivity']) $('#' + id).value = s[id];
    for (const [id, key] of [
      ['invert-camera', 'invert'],
      ['reduced-motion', 'reducedMotion'],
      ['vibration', 'vibration'],
    ])
      $('#' + id).checked = s[key];
    $('#vibration').closest('label').hidden = typeof navigator.vibrate !== 'function';
  }
  journal() {
    const s = this.getState().state,
      i = currentQuest(s);
    $('#journal-content').innerHTML =
      `<p class="journal-summary">${adventureSummary(s)}</p><h3>${s.finale ? 'A ilha é sua' : QUESTS[i]?.title || 'A luz espera no Cume'}</h3><p>${s.finale ? 'Visite seus amigos, siga a água e aproveite o céu.' : i === 5 ? 'Leve as cinco estrelas até a Lanterna do Festival.' : s.talked[i] ? QUESTS[i].task : QUESTS[i].hint}</p><ol class="friend-checklist">${QUESTS.map((q, j) => `<li><span class="journal-portrait">${portrait(j)}</span><span><strong>${q.name}</strong><small>${q.place} · ${s.talked[j] ? 'Encontrado' : 'A caminho'}</small></span><span class="check-star" aria-label="${s.stars[j] ? 'Estrela recuperada' : 'Estrela por encontrar'}">${s.stars[j] ? '★' : '☆'}</span></li>`).join('')}</ol>`;
  }
}
