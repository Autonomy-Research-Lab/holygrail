import { globFiles, readFile } from '../utils/fsUtils.js';

function makeResult(id, message, category, severity, status, file = null, recommendation = '') {
  return { id, message, category, severity, status, file, recommendation };
}

async function checkHealthEndpoints({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/(\/healthz|\/readyz|\/health)/.test(txt)) return makeResult('health-endpoints', 'Health endpoints detected', 'Observability', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('health-endpoints', 'No health endpoints detected (/healthz or /readyz)', 'Observability', 'medium', 'warn', null, 'Add basic health and readiness endpoints');
}

async function checkStructuredLogging({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/winston|pino|bunyan|logger\.info\(|logger\.error\(/i.test(txt)) return makeResult('structured-logging', 'Structured logging detected', 'Observability', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('structured-logging', 'No structured JSON logging library detected', 'Observability', 'low', 'warn', null, 'Use structured logging (winston/pino) for better observability');
}

async function checkErrorTracking({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/@sentry\/node|Sentry.init|rollbar|bugsnag/i.test(txt)) return makeResult('error-tracking', 'Error-tracking detected', 'Observability', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('error-tracking', 'No error-tracking (Sentry/Rollbar) detected', 'Observability', 'low', 'warn', null, 'Consider integrating Sentry or similar for exception monitoring');
}

async function checkRequestIdMiddleware({ path: base }) {
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/x-request-id|request-id|req\.id|cls-hooked|cls/.test(txt)) return makeResult('request-id', 'Request ID injection detected', 'Observability', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('request-id', 'No request-id middleware detected', 'Observability', 'low', 'warn', null, 'Add request ID middleware to correlate logs and traces');
}

async function checkBasicMonitoring({ path: base }) {
  // Detect references to Prometheus metrics or similar
  const files = await globFiles('**/*.{js,ts}', { cwd: base, nodir: true, ignore: ['**/node_modules/**'] });
  for (const f of files) {
    try {
      const txt = await readFile(path.join(base, f), 'utf8');
      if (/prom-client|prometheus|opentelemetry|otel/gi.test(txt)) return makeResult('monitoring', 'Monitoring hooks detected', 'Observability', 'info', 'pass', f, '');
    } catch (e) {}
  }
  return makeResult('monitoring', 'No basic monitoring hooks detected', 'Observability', 'low', 'warn', null, 'Add basic metrics / monitoring (Prometheus/OpenTelemetry)');
}

import path from 'path';

export async function runChecks(opts) {
  const checks = [checkHealthEndpoints, checkStructuredLogging, checkErrorTracking, checkRequestIdMiddleware, checkBasicMonitoring];
  const results = [];
  for (const c of checks) {
    try { results.push(await c(opts)); } catch (e) { results.push({ id: 'internal-observability', message: `Error: ${e.message}`, category: 'Observability', severity: 'critical', status: 'fail', file: null, recommendation: '' }); }
  }
  return results;
}

export default { runChecks };
