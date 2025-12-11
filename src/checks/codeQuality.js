import path from 'path';
import { fileExists, listAllCodeFiles, readFile, globFiles } from '../utils/fsUtils.js';
import { parseToAst, findConsoleLogs, collectImportSpecifiers, findPatternsInStrings } from '../utils/astUtils.js';

function makeResult(id, message, category, severity, status, file = null, recommendation = '') {
  return { id, message, category, severity, status, file, recommendation };
}

async function checkEnvCommitted({ path: base }) {
  const envPath = path.join(base, '.env');
  const giPath = path.join(base, '.gitignore');
  const exists = await fileExists(envPath);
  const gi = await fileExists(giPath);
  if (exists && gi) {
    const giContent = await readFile(giPath, 'utf8');
    if (!giContent.split('\n').some(l => l.trim() === '.env')) {
      return makeResult('env-committed', '.env is present but not ignored in .gitignore', 'Code Quality', 'high', 'fail', envPath, 'Add .env to .gitignore and rotate secrets');
    }
    return makeResult('env-committed', '.env present but ignored in .gitignore', 'Code Quality', 'low', 'pass', envPath, 'Consider not committing .env');
  }
  if (exists) return makeResult('env-committed', '.env committed and no .gitignore found', 'Code Quality', 'high', 'fail', envPath, 'Add .gitignore and remove .env from repo');
  return makeResult('env-committed', '.env not found', 'Code Quality', 'info', 'pass', null, 'Use .env.example instead');
}

async function checkSecretsInCode({ path: base }) {
  const files = await listAllCodeFiles(base);
  const regexes = [/(?:AKIA|ASIA)[A-Z0-9]{16}/, /-----BEGIN PRIVATE KEY-----/, /SECRET[_-]?KEY\s*=\s*['\"][^'\"]{6,}/i, /password\s*[:=]\s*['\"][^'\"]+/i];
  const hits = [];
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      for (const r of regexes) if (r.test(txt)) hits.push({ file: f, pattern: String(r) });
    } catch (e) { /* ignore */ }
  }
  if (hits.length) return makeResult('secrets-detected', `Potential secrets detected in ${hits.length} files`, 'Code Quality', 'critical', 'fail', hits[0].file, 'Rotate secrets and add to secure vault');
  return makeResult('secrets-detected', 'No obvious secrets detected by regex scans', 'Code Quality', 'low', 'pass', null, 'Consider secret scanning CI');
}

async function checkMissingGitignore({ path: base }) {
  const gi = await fileExists(path.join(base, '.gitignore'));
  if (!gi) return makeResult('missing-gitignore', '.gitignore missing', 'Code Quality', 'medium', 'fail', null, 'Add a sensible .gitignore');
  return makeResult('missing-gitignore', '.gitignore found', 'Code Quality', 'info', 'pass', '.gitignore', '');
}

async function checkDockerfileExists({ path: base }) {
  const ok = await fileExists(path.join(base, 'Dockerfile'));
  return ok ? makeResult('dockerfile-exists', 'Dockerfile exists', 'Code Quality', 'info', 'pass', 'Dockerfile', '') : makeResult('dockerfile-exists', 'Dockerfile not found', 'Code Quality', 'medium', 'fail', null, 'Add a Dockerfile if using container deployments');
}

async function checkMissingTSConfig({ path: base }) {
  const ok = await fileExists(path.join(base, 'tsconfig.json'));
  if (!ok) return makeResult('missing-tsconfig', 'tsconfig.json not found', 'Code Quality', 'low', 'warn', null, 'If using TypeScript, add tsconfig.json');
  return makeResult('missing-tsconfig', 'tsconfig.json present', 'Code Quality', 'info', 'pass', 'tsconfig.json', '');
}

async function checkConsoleLogs({ path: base }) {
  const files = await listAllCodeFiles(base);
  const hits = [];
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      const ast = parseToAst(txt, f);
      const cs = findConsoleLogs(ast);
      if (cs.length) hits.push({ file: f, count: cs.length });
    } catch (e) {}
  }
  if (hits.length) return makeResult('console-logs', `console.log found in ${hits.length} files`, 'Code Quality', 'medium', 'warn', hits[0].file, 'Remove console.log before production; use structured logging');
  return makeResult('console-logs', 'No console.log calls detected', 'Code Quality', 'info', 'pass', null, '');
}

async function checkUnusedImports({ path: base }) {
  const files = await listAllCodeFiles(base);
  const issues = [];
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      const ast = parseToAst(txt, f);
      const imports = collectImportSpecifiers(ast);
      const lower = txt.toLowerCase();
      for (const imp of imports) {
        const name = imp.local;
        const re = new RegExp(`\\b${name}\\b`);
        if (!re.test(txt) || (txt.indexOf(name) === txt.indexOf('import') )) {
          issues.push({ file: f, name });
        }
      }
    } catch (e) {}
  }
  if (issues.length) return makeResult('unused-imports', `Possible unused imports in ${issues.length} locations`, 'Code Quality', 'low', 'warn', issues[0].file, 'Clean up unused imports');
  return makeResult('unused-imports', 'No obvious unused imports found', 'Code Quality', 'info', 'pass', null, '');
}

async function checkUnsafeSQLPatterns({ path: base }) {
  const files = await listAllCodeFiles(base);
  const hits = [];
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      if (/DROP\s+TABLE/i.test(txt) || /ALTER\s+TABLE\s+.*DROP\s+COLUMN/i.test(txt) || /\+\s*\w+\s*\+\s*\"/i.test(txt)) {
        hits.push({ file: f });
      }
    } catch (e) {}
  }
  if (hits.length) return makeResult('unsafe-sql', 'Potential raw or destructive SQL patterns detected', 'Code Quality', 'high', 'fail', hits[0].file, 'Review SQL strings and use parameterized queries');
  return makeResult('unsafe-sql', 'No obvious unsafe SQL patterns detected', 'Code Quality', 'info', 'pass', null, '');
}

export async function runChecks(opts) {
  const checks = [
    checkEnvCommitted,
    checkSecretsInCode,
    checkMissingGitignore,
    checkDockerfileExists,
    checkMissingTSConfig,
    checkConsoleLogs,
    checkUnusedImports,
    checkUnsafeSQLPatterns
  ];
  const results = [];
  for (const c of checks) {
    try {
      const r = await c(opts);
      results.push(r);
    } catch (e) {
      results.push(makeResult('internal-codequality', `Error: ${e.message}`, 'Code Quality', 'critical', 'fail', null, ''));
    }
  }
  return results;
}

export default { runChecks };
