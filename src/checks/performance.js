import { globFiles, readFile } from '../utils/fsUtils.js';

function makeResult(id, message, category, severity, status, file = null, recommendation = '') {
  return { id, message, category, severity, status, file, recommendation };
}

async function checkSyncCalls({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  const hits = [];
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/\.readFileSync\(|\.writeFileSync\(|fs\.readFileSync\(/.test(txt)) hits.push(f);
    } catch (e) {}
  }
  if (hits.length) return makeResult('sync-calls', `Blocking sync calls detected in ${hits.length} files`, 'Performance', 'medium', 'warn', hits[0], 'Avoid sync filesystem calls in server code');
  return makeResult('sync-calls', 'No obvious sync blocking calls', 'Performance', 'info', 'pass', null, '');
}

async function checkBlockingLoops({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  const hits = [];
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/for\s*\(|while\s*\(|forEach\(/.test(txt) && /query\(|fetch\(|axios\.|await\s+/i.test(txt)) hits.push(f);
    } catch (e) {}
  }
  if (hits.length) return makeResult('blocking-loops', 'Potential blocking loops with async calls detected', 'Performance', 'medium', 'warn', hits[0], 'Avoid awaiting inside unbounded loops; use batching');
  return makeResult('blocking-loops', 'No obvious blocking loops', 'Performance', 'info', 'pass', null, '');
}

async function checkMissingCache({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/redis|ioredis|memcached|cache\./i.test(txt)) return makeResult('cache', 'Caching layer detected', 'Performance', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('cache', 'No caching layer detected (redis/etc)', 'Performance', 'low', 'warn', null, 'Consider adding caching for heavy read patterns');
}

async function checkNPlusOne({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  const hits = [];
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/for\s*\(.*\)\s*\{[\s\S]*\.(find|query)\(/i.test(txt) || /\.forEach\(.*\)\s*\{[\s\S]*\.(find|query)\(/i.test(txt)) hits.push(f);
    } catch (e) {}
  }
  if (hits.length) return makeResult('n-plus-one', 'Potential N+1 query pattern detected', 'Performance', 'high', 'fail', hits[0], 'Review DB access patterns and batch queries');
  return makeResult('n-plus-one', 'No obvious N+1 patterns', 'Performance', 'info', 'pass', null, '');
}

export async function runChecks(opts) {
  const checks = [checkSyncCalls, checkBlockingLoops, checkMissingCache, checkNPlusOne];
  const results = [];
  for (const c of checks) {
    try { results.push(await c(opts)); } catch (e) { results.push(makeResult('internal-performance', `Error: ${e.message}`, 'Performance', 'critical', 'fail', null, '')); }
  }
  return results;
}

export default { runChecks };
