import path from 'path';
import { fileExists, folderSizeBytes, globFiles } from '../utils/fsUtils.js';
import { tryDockerBuild } from '../utils/dockerUtils.js';

function makeResult(id, message, category, severity, status, file = null, recommendation = '') {
  return { id, message, category, severity, status, file, recommendation };
}

async function checkDockerfile({ path: base }) {
  const ok = await fileExists(path.join(base, 'Dockerfile'));
  return ok ? makeResult('dockerfile', 'Dockerfile present', 'Infrastructure', 'info', 'pass', 'Dockerfile', '') : makeResult('dockerfile', 'Dockerfile missing', 'Infrastructure', 'high', 'fail', null, 'Add Dockerfile if deploying in containers');
}

async function checkDockerBuild({ path: base, noDocker = false }) {
  if (noDocker) return makeResult('docker-build', 'Docker checks skipped via --no-docker', 'Infrastructure', 'info', 'warn', null, 'Docker checks were skipped');
  const df = path.join(base, 'Dockerfile');
  const res = tryDockerBuild(base, false);
  if (res.error) return makeResult('docker-build', `Docker not available: ${res.error}`, 'Infrastructure', 'low', 'warn', null, 'Install Docker to enable build checks');
  return res.ok ? makeResult('docker-build', 'Docker build succeeded', 'Infrastructure', 'info', 'pass', 'Dockerfile', '') : makeResult('docker-build', 'Docker build failed', 'Infrastructure', 'medium', 'fail', 'Dockerfile', 'Fix Dockerfile errors');
}

async function checkCIWorkflow({ path: base }) {
  const wfs = await globFiles('.github/workflows/*', { cwd: base, nodir: true });
  if (wfs && wfs.length) return makeResult('ci-detected', 'CI workflows detected', 'Infrastructure', 'info', 'pass', wfs[0], '');
  return makeResult('ci-detected', 'No CI workflows detected (.github/workflows)', 'Infrastructure', 'medium', 'fail', null, 'Add GitHub Actions or other CI to run tests/linting');
}

async function checkEnvExample({ path: base }) {
  const ok = await fileExists(path.join(base, '.env.example'));
  return ok ? makeResult('env-example', '.env.example found', 'Infrastructure', 'info', 'pass', '.env.example', '') : makeResult('env-example', '.env.example missing', 'Infrastructure', 'low', 'warn', null, 'Add .env.example with necessary env variable names');
}

async function checkComposeFile({ path: base }) {
  const ok = await fileExists(path.join(base, 'docker-compose.yml')) || await fileExists(path.join(base, 'docker-compose.yaml'));
  return ok ? makeResult('compose', 'docker-compose file found', 'Infrastructure', 'info', 'pass', 'docker-compose.yml', '') : makeResult('compose', 'docker-compose file not found', 'Infrastructure', 'info', 'pass', null, 'Optional: add docker-compose if you run multi-container setups');
}

async function checkLargeDockerContext({ path: base }) {
  try {
    const size = await folderSizeBytes(base);
    const mb = size / (1024*1024);
    if (mb > 300) return makeResult('large-docker-context', `Project size ${Math.round(mb)}MB may lead to large Docker context`, 'Infrastructure', 'low', 'warn', null, 'Reduce build context with .dockerignore');
    return makeResult('large-docker-context', `Docker context size OK (${Math.round(mb)}MB)`, 'Infrastructure', 'info', 'pass', null, '');
  } catch (e) {
    return makeResult('large-docker-context', 'Could not compute project size', 'Infrastructure', 'low', 'warn', null, '');
  }
}

export async function runChecks(opts) {
  const checks = [checkDockerfile, checkDockerBuild, checkCIWorkflow, checkEnvExample, checkComposeFile, checkLargeDockerContext];
  const results = [];
  for (const c of checks) {
    try { results.push(await c(opts)); } catch (e) { results.push(makeResult('internal-infra', `Error: ${e.message}`, 'Infrastructure', 'critical', 'fail', null, '')); }
  }
  return results;
}

export default { runChecks };
