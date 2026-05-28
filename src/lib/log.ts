/* eslint-disable no-console */
const COLOR = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
};

export const log = {
  step(stage: string, msg: string) {
    console.log(`${COLOR.cyan}[${stage}]${COLOR.reset} ${msg}`);
  },
  ok(stage: string, msg: string) {
    console.log(`${COLOR.green}[${stage}]${COLOR.reset} ${msg}`);
  },
  warn(stage: string, msg: string) {
    console.log(`${COLOR.yellow}[${stage}]${COLOR.reset} ${msg}`);
  },
  err(stage: string, msg: string) {
    console.error(`${COLOR.red}[${stage}]${COLOR.reset} ${msg}`);
  },
  info(msg: string) {
    console.log(`${COLOR.dim}${msg}${COLOR.reset}`);
  },
  banner(msg: string) {
    console.log(`\n${COLOR.magenta}━━━ ${msg} ━━━${COLOR.reset}`);
  },
};
