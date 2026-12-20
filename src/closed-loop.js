'use strict';
// Compare feedback policies on identical tasks. Each method gets only its own answers.
const {targetWeights, pairedSE} = require('./personalize-bench.js');
const A = globalThis.AtlasAgent, E = globalThis.AtlasEval, P = globalThis.AtlasPersonal;
const seed = 20261220, trainingSeed = 17, episodes = 60000, authors = 32, rounds = 8;
const mean = values => values.reduce((x,y) => x+y,0) / values.length;

function replay(tasks, fit) {
  const history = [];
  let net = 0, turns = 0, silent = 0, missed = 0;
  for (const {initial, lock, target} of tasks) {
    const choose = fit([...history]);
    let state = A.start(initial, lock);
    while (state.left) {
      const action = choose(state);
      if (action === 0) break;
      if (!A.actions(state).includes(action)) throw Error('Invalid action');
      const yes = A.accepts(state, action, target);
      net += A.reward(action, yes);
      turns++;
      state = A.step(state, action, yes);
    }
    if (state.possible === 255) {
      silent++;
      if ((initial ^ target) & ~lock) missed++;
    }
    history.push(state.possible);
  }
  return {history,net,turns,silent,missed};
}

function run() {
  const q = A.train(trainingSeed,episodes).choose;
  const methods = {
    q: () => q,
    personal: history => history.length ? P.train(history,trainingSeed,episodes).choose : q,
    greedy: history => E.planner(P.estimate(history),false),
  };
  const results = [];
  for (const distribution of ['stable','independent']) {
    const random = A.rng(seed);
    const cohort = Array.from({length:authors}, (_,i) => {
      const weights = targetWeights(i%8, distribution === 'stable');
      const tasks = Array.from({length:rounds}, () => A.sample(random,weights));
      return {weights,tasks};
    });
    const baseline = cohort.map(({weights}) => E.evaluate(q,weights).net);
    for (const [method,fit] of Object.entries(methods)) {
      const scores = cohort.map(({weights,tasks},i) => {
        const past = replay(tasks,fit);
        const fresh = E.evaluate(fit(past.history), weights);
        return {
          historyNet: past.net, historyTurns: past.turns / rounds,
          silentRate: past.silent / rounds, missedRate: past.missed / rounds,
          silentTailRate: Number(past.history.slice(-4).every(mask => mask === 255)),
          ...fresh, delta: fresh.net - baseline[i],
        };
      });
      const row = {distribution,method};
      for (const key of Object.keys(scores[0])) row[key] = mean(scores.map(s => s[key]));
      row.stderr = pairedSE(scores.map(s => s.delta));
      results.push(row);
    }
  }
  return {seed,trainingSeed,episodes,authors,rounds,results};
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (!args.length) console.table(run().results);
  else if (args.length === 1 && args[0] === '--json') console.log(JSON.stringify(run(),null,2));
  else {
    console.error('Usage: node src/closed-loop.js [--json]');
    process.exitCode = 1;
  }
}
module.exports = {replay, run};
