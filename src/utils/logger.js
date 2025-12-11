import chalk from 'chalk';

const symbols = {
  pass: chalk.green('✓'),
  fail: chalk.red('✗'),
  warn: chalk.yellow('!')
};

export default {
  info: (msg) => console.log(chalk.blue(msg)),
  debug: (msg) => console.debug(chalk.gray(msg)),
  pass: (msg) => console.log(symbols.pass, msg),
  fail: (msg) => console.log(symbols.fail, msg),
  warn: (msg) => console.log(symbols.warn, msg)
};
