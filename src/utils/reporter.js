import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';

function banner() {
  return [
    '┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓',
    '┃   VIBECODING HOLYGRAIL CLI    ┃',
    '┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛'
  ].join('\n');
}

function statusSymbol(status) {
  if (status === 'pass') return chalk.green('✓');
  if (status === 'warn') return chalk.yellow('!');
  return chalk.red('✗');
}

export async function writeReport({ results, score, breakdown, output = 'holygrail-report.json' }) {
  const payload = { generatedAt: new Date().toISOString(), score, breakdown, results };
  await fs.writeFile(output, JSON.stringify(payload, null, 2), 'utf8');
  return output;
}

export function printReport({ results, score }) {
  console.log(chalk.bold(banner()));
  console.log();
  for (const r of results) {
    const sym = statusSymbol(r.status);
    const line = `${sym} ${chalk.bold(r.message)}${r.file ? ` — ${r.file}` : ''}`;
    if (r.status === 'pass') console.log(chalk.green(line));
    else if (r.status === 'warn') console.log(chalk.yellow(line));
    else console.log(chalk.red(line));
  }
  console.log();
  const verdict = score >= 80 ? chalk.green('Production-ready') : score >= 60 ? chalk.yellow('Needs work') : chalk.red('Not production-ready');
  console.log(chalk.bold(`Score: ${score}/100 → ${verdict}`));
  console.log(chalk.gray(`Full report saved to holygrail-report.json`));
}

export default { writeReport, printReport };
