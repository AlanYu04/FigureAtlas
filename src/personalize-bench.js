'use strict';
require('./agent.js');
require('./evaluate.js');
require('./personalize.js');
const A = globalThis.AtlasAgent;
const E = globalThis.AtlasEval;
const P = globalThis.AtlasPersonal;
const history = [0,1,4,8];
const seed = 20261220, trainingSeed = 17, episodes = 60000, authors = 32;
const metrics = ['net','turns','gain','violations','success'];

// Stable: every bit independently flips away from the author's center with
// probability 1/10. Independent: all 8 targets equally likely every time.
function targetWeights(center, stable) {
  return Array.from({length:8}, (_,t) => stable ? 9 ** (3 - A.count[center ^ t]) : 1);
}

// The population policy is frozen throughout collection. The only evidence
// delivered to any adaptation method is one final compatible set per session.
function collect(random, weights, choose) {
  const {initial, lock, target} = A.sample(random, weights);
  let state = A.start(initial, lock);
  while (state.left) {
    const action = choose(state);
    if (!action) break;
    state = A.step(state, action, A.accepts(state, action, target));
  }
  return state.possible;
}

// Recommend one bit at a time toward the static marginal majority. No posterior
// update inside the session; the action mask prevents repeating rejected bits.
function majority(prior) {
  const preferences = [1,2,4].map(bit => {
    const p = prior.reduce((sum,v,t) => sum + (t & bit ? v : 0), 0);
    return {bit, on: p > 0.5, confidence: Math.abs(p - 0.5)};
  }).sort((a,b) => b.confidence - a.confidence);
  return state => {
    const valid = A.actions(state);
    for (const {bit,on,confidence} of preferences) {
      if (confidence > 1e-12 && Boolean(state.look & bit) !== on && valid.includes(bit)) return bit;
    }
    return 0;
  };
}

const mean = values => values.reduce((x,y) => x+y,0) / values.length;

// Authors are balanced across eight centers. Estimate variability of paired
// differences from independent histories within each fixed center stratum.
function pairedSE(deltas) {
  let variance = 0;
  for (let center=0; center<8; center++) {
    const values = deltas.filter((_,i) => i % 8 === center);
    const average = mean(values);
    const squares = values.reduce((sum,v) => sum + (v-average)**2, 0);
    variance += squares / (values.length * (values.length - 1));
  }
  return Math.sqrt(variance) / 8;
}

function run() {
  const q = A.train(trainingSeed, episodes).choose;
  const results = [];
  for (const distribution of ['stable','independent']) {
    // Common draws across conditions for start and lock. All k use nested
    // prefixes of one history. No test episodes contribute to these prefixes.
    const random = A.rng(seed);
    const cohorts = Array.from({length:authors}, (_,i) => {
      const weights = targetWeights(i%8, distribution === 'stable');
      const feedback = Array.from({length:history.at(-1)}, () => collect(random, weights, q));
      return {weights, feedback};
    });
    for (const k of history) {
      const scores = {q:[], personal:[], greedy:[], majority:[]};
      for (const {feedback, weights} of cohorts) {
        const evidence = feedback.slice(0,k);
        const estimated = P.estimate(evidence);
        const policies = {
          q,
          personal: k ? P.train(evidence,trainingSeed,episodes).choose : q,
          greedy: E.planner(estimated,false),
          majority: majority(estimated),
        };
        // Conditional on the center, integrate a fresh task over all 448
        // initial/lock/target combinations rather than replaying the history.
        for (const [method,choose] of Object.entries(policies)) {
          scores[method].push(E.evaluate(choose, weights));
        }
      }
      for (const [method,values] of Object.entries(scores)) {
        const row = {distribution,k,method};
        for (const metric of metrics) row[metric] = mean(values.map(s => s[metric]));
        const deltas = values.map((s,i) => s.net - scores.q[i].net);
        row.delta = mean(deltas);
        row.stderr = pairedSE(deltas);
        if (method === 'personal') {
          const vsGreedy = values.map((s,i) => s.net - scores.greedy[i].net);
          row.greedyDelta = mean(vsGreedy);
          row.greedyStderr = pairedSE(vsGreedy);
        }
        results.push(row);
      }
    }
  }
  // Upper bound without author identity or history under the uniform population.
  const pooledOracle = E.evaluate(E.planner(A.priors.independent,true),A.priors.independent);
  return {seed,trainingSeed,authors,episodes,history:[...history],pooledOracle,results};
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--json') {
    console.log(JSON.stringify(run(), null, 2));
  } else if (!args.length) {
    const report = run();
    console.log('History seed',seed,'· Training seed',trainingSeed,'· Authors per condition',authors,
      '· Episodes per policy',episodes);
    console.log('Delta = paired net minus frozen Q. SE covers histories conditional on the centers.');
    console.table(report.results.map(({distribution,k,method,net,delta,stderr,turns,gain,violations,success}) =>
      ({distribution,k,method,net:net.toFixed(5),delta:delta.toFixed(5),stderr:stderr.toFixed(5),
        turns:turns.toFixed(3),gain:gain.toFixed(3),violations,success:(100*success).toFixed(2)+'%'})));
  } else {
    console.error('Usage: node src/personalize-bench.js [--json]');
    process.exitCode = 1;
  }
}

module.exports = {run, targetWeights, collect, majority, pairedSE};
