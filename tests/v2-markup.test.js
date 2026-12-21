import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

test('diagnostic artifacts default to portable project paths', () => {
  for (const script of ['benchmark', 'cinematic']) {
    const code = readFileSync(new URL(`../scripts/${script}.mjs`, import.meta.url), 'utf8');
    assert.ok(!code.includes('/Users/') && !code.includes('/home/'), script);
  }
});

test('v2 presents a Brazilian Portuguese title and complete shared guide', () => {
  assert.match(html, /<html lang="pt-BR">/);
  assert.match(html, /<title>Cinnamoroll e a Ilha Cloudberry<\/title>/);
  for (const text of [
    'Como jogar',
    'A história',
    'Seu objetivo',
    'Estrelas de Açúcar',
    'Entendi, vamos jogar',
    'Campo do Café',
    'Lago do Leite',
    'Cachoeira Sussurro',
    'Gruta de Cristal',
    'Raiz de Canela',
  ])
    assert.ok(html.includes(text), text);
  assert.match(html, /id="help"[^>]*role="dialog"/);
  assert.equal((html.match(/data-portrait="[0-4]"/g) || []).length, 5);
  assert.ok((html.match(/data-open="help"/g) || []).length >= 2);
});

test('v2 exposes accessible journal, onboarding and settings controls', () => {
  for (const id of [
    'saved-summary',
    'mission-label',
    'intro',
    'intro-count',
    'intro-title',
    'intro-text',
    'intro-art',
    'intro-next',
    'intro-skip',
    'hint',
    'hint-text',
    'dismiss-hint',
    'journal-panel',
    'journal-content',
    'settings-panel',
    'sensitivity',
    'invert-camera',
    'reduced-motion',
    'vibration',
    'exit-title',
    'credits',
  ])
    assert.ok(html.includes(`id="${id}"`), id);
  for (const tab of ['journal', 'settings', 'help']) assert.ok(html.includes(`data-tab="${tab}"`));
  assert.match(html, /Você trouxe a luz de volta!/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /touch-action:\s*pan-y/);
  assert.match(css, /focus-visible/);
});
