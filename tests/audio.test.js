import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioGarden } from '../src/audio.js';

function audioFixture() {
  const nodes = [];
  const param = () => ({
    value: 0,
    setValueAtTime(v) {
      this.value = v;
    },
    setTargetAtTime(v) {
      this.value = v;
    },
    linearRampToValueAtTime(v) {
      this.value = v;
    },
    exponentialRampToValueAtTime(v) {
      this.value = v;
    },
    cancelScheduledValues() {},
  });
  const node = (kind) => {
    const n = {
      kind,
      connections: [],
      gain: param(),
      frequency: param(),
      Q: param(),
      connect(destination) {
        this.connections.push(destination);
        return destination;
      },
      start() {
        this.started = true;
      },
      stop() {
        this.stopped = true;
      },
      disconnect() {},
    };
    nodes.push(n);
    return n;
  };
  class Context {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = node('destination');
    }
    resume() {
      return Promise.resolve();
    }
    createGain() {
      return node('gain');
    }
    createOscillator() {
      return node('oscillator');
    }
    createBiquadFilter() {
      return node('filter');
    }
    createConvolver() {
      return node('convolver');
    }
    createBufferSource() {
      return node('source');
    }
    createBuffer(channels, length) {
      return { getChannelData: () => new Float32Array(length), numberOfChannels: channels, length };
    }
  }
  const previous = globalThis.window;
  globalThis.window = { AudioContext: Context };
  const audio = new AudioGarden();
  return {
    audio,
    nodes,
    restore() {
      globalThis.window = previous;
    },
  };
}

test('sound waits for a user gesture and muting silences voices already playing', () => {
  const f = audioFixture();
  try {
    f.audio.update();
    assert.equal(f.nodes.length, 0);
    f.audio.unlock();
    f.audio.update();
    assert.ok(f.nodes.some((n) => n.kind === 'oscillator' && n.started));
    assert.ok(f.audio.master, 'all voices share a master bus');
    f.audio.toggle();
    assert.equal(f.audio.master.gain.value, 0);
    assert.equal(f.audio.userMuted, true);
    f.audio.toggle();
    assert.equal(f.audio.master.gain.value, 1);
  } finally {
    f.restore();
  }
});

test('live music and effects sliders change their buses independently and clamp old saved values', () => {
  const f = audioFixture();
  try {
    f.audio.unlock();
    f.audio.music = 0.18;
    f.audio.fx = 0.42;
    assert.equal(f.audio.musicBus?.gain.value, 0.18);
    assert.equal(f.audio.fxBus?.gain.value, 0.42);
    f.audio.music = -3;
    f.audio.fx = 9;
    assert.equal(f.audio.music, 0);
    assert.equal(f.audio.fx, 1);
    assert.equal(f.audio.musicBus.gain.value, 0);
  } finally {
    f.restore();
  }
});

test('ambient water and musical mood follow the world while steps remain rate limited', () => {
  const f = audioFixture();
  try {
    f.audio.unlock();
    const heard = [];
    const sfx = f.audio.sfx.bind(f.audio);
    f.audio.sfx = (name) => {
      heard.push(name);
      sfx(name);
    };
    f.audio.update({
      position: { x: 22, y: 0, z: 3 },
      moving: true,
      grounded: false,
      underwater: true,
    });
    assert.equal(f.audio.getState().mood, 'water');
    assert.ok(f.audio.getState().water > 0);
    assert.equal(heard.filter((n) => n === 'step').length, 0);
    f.audio.context.currentTime = 1;
    f.audio.update({ position: { x: 28, y: 2, z: -56 }, moving: true, grounded: true });
    f.audio.update({ position: { x: 28, y: 2, z: -56 }, moving: true, grounded: true });
    assert.equal(f.audio.getState().mood, 'grotto');
    assert.equal(heard.filter((n) => n === 'step').length, 1);
    f.audio.update({ finale: true });
    assert.equal(f.audio.getState().mood, 'finale');
    assert.ok(
      f.nodes.some((n) => n.kind === 'convolver' && n.buffer),
      'reverb is generated offline',
    );
  } finally {
    f.restore();
  }
});
