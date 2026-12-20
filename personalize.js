// Learn between sessions from sets of compatible targets, never from target labels.
// Include one final possible mask per completed session, not one mask per click.
(() => {
  'use strict';
  const A = globalThis.AtlasAgent;

  function estimate(evidence) {
    if (!Array.isArray(evidence)) throw new TypeError('反馈历史应为数组');
    const frequency = new Map();
    for (const mask of evidence) {
      if (!Number.isInteger(mask) || mask < 0 || mask > 255) throw new RangeError('无效的反馈掩码');
      // Zero means contradictory answers. The full set adds no information.
      if (mask !== 0 && mask !== 255) frequency.set(mask, (frequency.get(mask) || 0) + 1);
    }
    const weights = A.priors.aligned;
    const total = weights.reduce((x,y) => x+y,0);
    // One population pseudo-observation, equivalent to Dirichlet(1 + base) MAP.
    const base = weights.map(w => w / total);
    if (!frequency.size) return base;
    const observations = [...frequency.keys()].sort((a,b) => a-b).map(mask => ({
      count: frequency.get(mask),
      targets: base.map((_,i) => i).filter(i => mask & (1 << i)),
    }));
    const denominator = 1 + observations.reduce((n, entry) => n + entry.count, 0);
    let p = base;
    // EM for set-censored categorical observations. Under a fixed query policy
    // all surviving targets produce exactly the same observed answer sequence.
    for (let i=0; i<256; i++) {
      const counts = [...base];
      for (const {count, targets} of observations) {
        const mass = targets.reduce((sum,t) => sum + p[t], 0);
        for (const t of targets) counts[t] += count * p[t] / mass;
      }
      const next = counts.map(n => n / denominator);
      if (next.every((v,t) => Math.abs(v - p[t]) < 1e-11)) return next;
      p = next;
    }
    return p;
  }

  function train(evidence, seed=17, episodes=60000) {
    const prior = estimate(evidence);
    if (evidence.every(mask => mask === 0 || mask === 255)) return A.train(seed, episodes);
    return A.train(seed, episodes, 1, prior);
  }

  globalThis.AtlasPersonal = {estimate, train};
})();
