import path from 'path';
import { fileExists, listAllCodeFiles, readFile } from '../utils/fsUtils.js';

function makeResult(id, message, category, severity, status, file = null, recommendation = '') {
  return { id, message, category, severity, status, file, recommendation };
}

async function checkOpenCORS({ path: base }) {
  const files = await listAllCodeFiles(base);
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      if (/cors\([^\)]*\*[^\)]*\)/i.test(txt) || /set\(['\"]Access-Control-Allow-Origin['\"],?\s*['\"]\*['\"]\)/i.test(txt)) {
        return makeResult('open-cors', 'Open CORS ("*") detected', 'Security', 'high', 'fail', f, 'Limit CORS origins to trusted domains');
      }
    } catch (e) {}
  }
  return makeResult('open-cors', 'No open CORS patterns detected', 'Security', 'info', 'pass', null, '');
}

async function checkMissingHelmet({ path: base }) {
  const files = await listAllCodeFiles(base);
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      if (/helmet\(/i.test(txt)) return makeResult('missing-helmet', 'Helmet usage detected', 'Security', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('missing-helmet', 'Helmet not detected (Express apps should use helmet)', 'Security', 'medium', 'warn', null, 'Install and use helmet for basic security headers');
}

async function checkWeakJWT({ path: base }) {
  const envPath = path.join(base, '.env');
  try {
    const txt = await readFile(envPath, 'utf8');
    const m = txt.match(/JWT[_-]?SECRET\s*=\s*(.+)/i);
    if (m && m[1]) {
      const val = m[1].trim();
      if (val.length < 32) return makeResult('weak-jwt', 'JWT secret appears shorter than 32 chars', 'Security', 'high', 'fail', envPath, 'Use a strong, random secret at least 32 characters');
      return makeResult('weak-jwt', 'JWT secret length looks sufficient', 'Security', 'info', 'pass', envPath, '');
    }
  } catch (e) {
    // no env
  }
  return makeResult('weak-jwt', 'JWT secret not found in .env', 'Security', 'low', 'warn', null, 'Ensure JWT secret is set and stored securely');
}

async function checkMissingRateLimiter({ path: base }) {
  const files = await listAllCodeFiles(base);
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      if (/rateLimit\(|express-rate-limit/.test(txt)) return makeResult('rate-limiter', 'Rate limiting middleware detected', 'Security', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('rate-limiter', 'No rate limiting middleware detected', 'Security', 'high', 'fail', null, 'Add rate limiting to protect endpoints');
}

async function checkAdminRoutes({ path: base }) {
  const files = await listAllCodeFiles(base);
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      if (/\/(admin|_admin)\b/.test(txt)) {
        // naive check: ensure mention of auth middleware nearby
        if (!/auth|ensureAuth|isAdmin|requireAuth/.test(txt)) return makeResult('admin-unprotected', 'Admin route found with no obvious protection', 'Security', 'high', 'fail', f, 'Protect admin routes with proper authentication and authorization');
      }
    } catch (e) {}
  }
  return makeResult('admin-unprotected', 'No unprotected admin routes detected', 'Security', 'info', 'pass', null, '');
}

async function checkInsecureCookies({ path: base }) {
  const files = await listAllCodeFiles(base);
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      if (/cookie[s]?[:=]?.*secure\s*:\s*false/i.test(txt) || /res\.cookie\(.*secure\s*:\s*false/i.test(txt)) return makeResult('insecure-cookies', 'Cookies set without secure flag', 'Security', 'medium', 'fail', f, 'Set secure and httpOnly flags for cookies in production');
    } catch (e) {}
  }
  return makeResult('insecure-cookies', 'No obvious insecure cookie flags', 'Security', 'info', 'pass', null, '');
}

async function checkReDoS({ path: base }) {
  const files = await listAllCodeFiles(base);
  for (const f of files) {
    try {
      const txt = await readFile(f, 'utf8');
      if (/new RegExp\(.+\+\+|\(\?:\)\+\+|\(.*\)\+\)/.test(txt)) return makeResult('redos', 'Potential ReDoS vulnerable regular expressions found', 'Security', 'medium', 'warn', f, 'Review regex usage for catastrophic backtracking');
    } catch (e) {}
  }
  return makeResult('redos', 'No obvious dangerous regex patterns found', 'Security', 'info', 'pass', null, '');
}

export async function runChecks(opts) {
  const checks = [
    checkOpenCORS,
    checkMissingHelmet,
    checkWeakJWT,
    checkMissingRateLimiter,
    checkAdminRoutes,
    checkInsecureCookies,
    checkReDoS
  ];
  const results = [];
  for (const c of checks) {
    try { results.push(await c(opts)); } catch (e) { results.push(makeResult('internal-security', `Error: ${e.message}`, 'Security', 'critical', 'fail', null, '')); }
  }
  return results;
}

export default { runChecks };
