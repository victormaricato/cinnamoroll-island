export function qualityProfile(requested, touch = false, pixelRatio = 1, lowGPU = false) {
  const tier = requested === 'auto' ? (touch || lowGPU ? 'low' : 'high') : requested;
  const profiles = {
    low: {
      dpr: 1,
      scale: 0.85,
      samples: 0,
      shadowSize: 1024,
      shadowHz: 10,
      bloom: false,
      reflections: false,
      dof: false,
    },
    high: {
      dpr: 1.5,
      scale: 1,
      samples: 2,
      shadowSize: 2048,
      shadowHz: 20,
      bloom: true,
      reflections: true,
      dof: false,
    },
    ultra: {
      dpr: 2,
      scale: 1,
      samples: 4,
      shadowSize: 2048,
      shadowHz: 30,
      bloom: true,
      reflections: true,
      dof: true,
    },
  };
  const profile = profiles[tier] || profiles.high;
  return {
    ...profile,
    tier: profiles[tier] ? tier : 'high',
    dpr: Math.min(pixelRatio, profile.dpr, touch ? 1.5 : 2),
  };
}
export class AdaptiveQuality {
  constructor(tier = 'high') {
    this.reset(tier);
  }
  reset(tier) {
    this.tier = tier;
    this.seconds = 0;
    this.slow = 0;
    this.frames = 0;
  }
  sample(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0 || seconds > 1) {
      this.reset(this.tier);
      return null;
    }
    this.seconds += Math.min(seconds, 0.25);
    this.frames++;
    if (seconds > 1 / 38) this.slow++;
    if (this.seconds < 6) return null;
    const next =
      this.slow / this.frames > 0.35
        ? { ultra: 'high', high: 'low' }[this.tier] || this.tier
        : this.tier;
    const changed = next !== this.tier;
    this.reset(next);
    return changed ? next : null;
  }
}
