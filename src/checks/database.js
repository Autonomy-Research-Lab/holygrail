import path from 'path';
import { globFiles, readFile, fileExists } from '../utils/fsUtils.js';

function makeResult(id, message, category, severity, status, file = null, recommendation = '') {
  return { id, message, category, severity, status, file, recommendation };
}

async function checkMigrationFolder({ path: base }) {
  const has1 = await fileExists(path.join(base, 'migrations'));
  const has2 = await fileExists(path.join(base, 'prisma', 'migrations'));
  if (has1 || has2) return makeResult('migrations-present', 'Migration folder(s) detected', 'Database', 'info', 'pass', has1 ? 'migrations' : 'prisma/migrations', '');
  // try glob patterns
  const found = await globFiles('**/migrations/**', { cwd: base, nodir: false });
  if (found && found.length) return makeResult('migrations-present', 'Migration folder(s) detected', 'Database', 'info', 'pass', found[0], '');
  return makeResult('migrations-present', 'No migration folders found', 'Database', 'medium', 'warn', null, 'Add migrations to manage schema changes');
}

async function checkDestructiveMigrations({ path: base }) {
  const files = await globFiles('**/*.sql', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/DROP\s+TABLE/i.test(txt) || /ALTER\s+TABLE\s+.*DROP\s+COLUMN/i.test(txt)) return makeResult('destructive-migrations', 'Destructive SQL statements found in migrations', 'Database', 'high', 'fail', f, 'Review and protect destructive operations');
    } catch (e) {}
  }
  return makeResult('destructive-migrations', 'No obvious destructive SQL found', 'Database', 'info', 'pass', null, '');
}

async function checkMissingPooling({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/createPool\(|pool\.query\(|Pool\(|new Pool\(/i.test(txt)) return makeResult('connection-pooling', 'Connection pooling detected', 'Database', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('connection-pooling', 'No connection pooling detected', 'Database', 'medium', 'warn', null, 'Use connection pooling for database connections');
}

export async function runChecks(opts) {
  const checks = [checkMigrationFolder, checkDestructiveMigrations, checkMissingPooling];
  const results = [];
  for (const c of checks) {
    try { results.push(await c(opts)); } catch (e) { results.push(makeResult('internal-db', `Error: ${e.message}`, 'Database', 'critical', 'fail', null, '')); }
  }
  return results;
}

export default { runChecks };
