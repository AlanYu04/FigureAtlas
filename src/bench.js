'use strict';
require('./agent.js');
require('./evaluate.js');

const args = process.argv.slice(2);
const A = globalThis.AtlasAgent;
if (args.length > 1 || (args.length && !['--json', '--policy'].includes(args[0]))) {
  console.error('Usage: node src/bench.js [--json | --policy]');
  process.exitCode = 1;
} else if (args[0] === '--policy') {
  console.log(JSON.stringify(A.exportTable(A.train())));
} else {
  const report = globalThis.AtlasEval.run();
  if (args[0] === '--json') {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log('Training on aligned only. Seeds:', report.seeds.join(', '),
      '· Episodes per seed:', report.episodes, '· Review cost:', A.cost);
    console.log('Exact weighted expectation over 448 initial / lock / target cases per distribution.');
    console.table(report.results.map(row => ({
      distribution: row.distribution, method: row.method,
      net: row.net.toFixed(5), turns: row.turns.toFixed(4), gain: row.gain.toFixed(4),
      violations: row.violations, success: (row.success * 100).toFixed(2) + '%',
      perSeedNet: row.perSeed.map(n => n.toFixed(5)).join(', '),
    })));
  }
}
