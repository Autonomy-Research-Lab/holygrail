#!/usr/bin/env node
import { Command } from 'commander';
import run from '../src/index.js';

const program = new Command();

program
  .name('holygrail')
  .description('Vibecoding Holygrail — Production readiness test kit')
  .option('--json', 'Output JSON only')
  .option('--debug', 'Enable debug output')
  .option('--no-docker', 'Skip Docker build checks')
  .option('-p, --path <path>', 'Path to scan', process.cwd())
  .parse();

const opts = program.opts();

await run({
  json: !!opts.json,
  debug: !!opts.debug,
  noDocker: !!opts.noDocker,
  path: opts.path
});
