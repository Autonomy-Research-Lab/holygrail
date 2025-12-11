import { spawnSync } from 'child_process';
import path from 'path';

export function tryDockerBuild(projectPath, debug = false) {
  try {
    const args = ['build', '-f', path.join(projectPath, 'Dockerfile'), '-t', 'holygrail-scantmp', projectPath];
    const res = spawnSync('docker', args, { encoding: 'utf8', stdio: 'pipe' });
    if (debug) console.log('docker build output:', res.stdout, res.stderr);
    if (res.status === 0) return { ok: true, output: res.stdout };
    return { ok: false, output: res.stderr || res.stdout };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
