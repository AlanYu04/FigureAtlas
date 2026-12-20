// Exact evaluation of the three-turn editing environment. Load agent.js first.
(() => {
  'use strict';
  const A = globalThis.AtlasAgent;
  const seeds = [17, 37, 73];
  const episodes = 60000;
  const metrics = ['net', 'turns', 'gain', 'violations', 'success'];

  function fixed(state) {
    const valid = A.actions(state);
    return [1, 2, 4].find(bit => valid.includes(bit)) || 0;
  }

  // A posterior is the prior restricted to targets consistent with the answers.
  // The planner sees only this posterior, never the sampled target.
  function planner(prior, lookAhead) {
    const cache = new Map();
    function mass(possible) {
      let total = 0;
      for (let t=0; t<8; t++) if (possible & (1 << t)) total += prior[t];
      return total;
    }
    function solve(state) {
      const key = A.key(state);
      if (cache.has(key)) return cache.get(key);
      const best = {action: 0, value: 0};
      const total = mass(state.possible);
      for (const action of A.actions(state)) {
        if (!action) continue;
        const yes = A.step(state, action, true);
        const no = A.step(state, action, false);
        const p = mass(yes.possible) / total;
        const future = child => lookAhead && child.left ? solve(child).value : 0;
        const value = p * (A.reward(action, true) + future(yes))
          + (1 - p) * (A.reward(action, false) + future(no));
        // Break ties in action order, with stop first.
        if (value > best.value + 1e-12) {
          best.action = action;
          best.value = value;
        }
      }
      cache.set(key, best);
      return best;
    }
    return state => solve(state).action;
  }

  function evaluate(choose, prior) {
    let total = 0, turns = 0, gain = 0, violations = 0, success = 0;
    for (let initial=0; initial<8; initial++) {
      for (let lock=0; lock<7; lock++) {
        // Exact weights: 78/120 for no lock and 7/120 for each remaining mask.
        for (let target=0; target<8; target++) {
          const weight = (lock === 0 ? 78 : 7) * prior[target];
          total += weight;
          let state = A.start(initial, lock);
          while (state.left) {
            const action = choose(state);
            if (action === 0) break;
            if (action & lock) {
              violations += weight;
              break;
            }
            const accepted = A.accepts(state, action, target);
            turns += weight;
            if (accepted) gain += weight * A.count[action];
            state = A.step(state, action, accepted);
          }
          if (((state.look ^ target) & ~lock) === 0) success += weight;
        }
      }
    }
    return {
      net: (gain - A.cost * turns) / total, turns: turns / total, gain: gain / total,
      violations: violations / total, success: success / total,
    };
  }

  function run() {
    // Train once on the default aligned prior. Evaluation never calls update().
    const learned = gamma => seeds.map(seed => A.train(seed, episodes, gamma).choose);
    const policies = {
      fixed: [fixed],
      greedy: [planner(A.priors.aligned, false)],
      myopic: learned(0),
      q: learned(1),
    };
    const results = [];
    for (const [distribution, prior] of Object.entries(A.priors)) {
      const methods = {...policies, oracle: [planner(prior, true)]};
      for (const [method, choices] of Object.entries(methods)) {
        const scores = choices.map(choose => evaluate(choose, prior));
        const row = {distribution, method};
        for (const metric of metrics) {
          row[metric] = scores.reduce((sum, score) => sum + score[metric], 0) / scores.length;
        }
        // Deterministic methods use the same result for all three training seeds.
        row.perSeed = seeds.map((_,i) => (scores[i] ?? scores[0]).net);
        results.push(row);
      }
    }
    return {seeds: [...seeds], episodes, results};
  }

  globalThis.AtlasEval = {run, planner, evaluate};
})();
