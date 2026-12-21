import test from 'node:test';
import assert from 'node:assert/strict';
import * as graphics from '../src/graphics.js';
import { createWater } from '../src/water.js';
import * as THREE from 'three';

test('graphics tuner exposes Portuguese accessible controls and applies changes live', () => {
  assert.equal(typeof graphics.createGraphicsTuner, 'function');
  const previous = globalThis.document,
    previousListener = globalThis.addEventListener;
  globalThis.document = {
    body: { append() {} },
    createElement(tag) {
      return {
        tagName: tag.toUpperCase(),
        children: [],
        attributes: {},
        append(child) {
          this.children.push(child);
        },
        setAttribute(key, value) {
          this.attributes[key] = value;
        },
      };
    },
  };
  globalThis.addEventListener = () => {};
  try {
    const controls = { sun: 2, exposure: 1, bloom: 0.1, fog: 0.003, waves: 1, grass: 1, dof: 0.08 };
    let updates = 0;
    const panel = graphics.createGraphicsTuner(controls, () => updates++);
    assert.equal(panel.attributes['aria-label'], 'Ajustes de luz e atmosfera');
    assert.equal(panel.children[0].textContent, 'Luz e atmosfera');
    assert.deepEqual(
      panel.children.slice(1).map((node) => node.textContent),
      [
        'Luz do sol',
        'Exposição',
        'Brilho suave',
        'Névoa',
        'Ondas',
        'Vegetação',
        'Profundidade de campo (Ultra)',
      ],
    );
    const input = panel.children[1].children[0];
    input.value = '1.4';
    input.oninput();
    assert.equal(controls.sun, 1.4);
    assert.equal(updates, 1);
  } finally {
    globalThis.document = previous;
    globalThis.addEventListener = previousListener;
  }
});

test('unsupported water quality reports its error in Portuguese', () => {
  const water = createWater(new THREE.Scene());
  try {
    assert.throws(() => water.setQuality('unknown'), /Qualidade da água não suportada/);
  } finally {
    water.dispose();
  }
});
