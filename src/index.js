import codeQuality from './checks/codeQuality.js';
import security from './checks/security.js';
import infra from './checks/infra.js';
import database from './checks/database.js';
import performance from './checks/performance.js';
import observability from './checks/observability.js';

import reporter from './utils/reporter.js';
import scoring from './utils/scoring.js';

const DEFAULT_OUTPUT = 'holygrail-report.json';

export default async function run(options = {}) {
  const path = options.path || process.cwd();
  const noDocker = !!options.noDocker;
  const debug = !!options.debug;

  const modules = [codeQuality, security, infra, database, performance, observability];

  const results = [];

  for (const mod of modules) {
    try {
      const res = await mod.runChecks({ path, noDocker, debug });
      if (Array.isArray(res)) results.push(...res);
    } catch (err) {
      results.push({
        id: `internal-${mod.name}`,
        message: `Error running checks: ${err.message}`,
        category: 'internal',
        severity: 'critical',
        status: 'fail',
        file: null,
        recommendation: 'See error output'
      });
      if (debug) console.error(err);
    }
  }

  const scoringResult = scoring.computeScore(results);

  await reporter.writeReport({ results, score: scoringResult.score, breakdown: scoringResult.breakdown, output: DEFAULT_OUTPUT });
  reporter.printReport({ results, score: scoringResult.score });

  if (options.json) {
    console.log(JSON.stringify({ results, score: scoringResult.score, breakdown: scoringResult.breakdown }, null, 2));
  }

  return { results, score: scoringResult.score };
}
