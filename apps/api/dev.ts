// The API and the worker while developing: compiles on every change and starts both again.
import { spawn } from 'node:child_process';

function run(...args: string[]) {
  return spawn(process.execPath, args, { stdio: 'inherit' });
}

const environment = '--env-file=.env.development';
const children = [
  run('node_modules/typescript/bin/tsc', '--watch', '--preserveWatchOutput'),
  run('--watch', '--watch-preserve-output', environment, 'dist/main.js'),
  run('--watch', '--watch-preserve-output', environment, 'dist/worker.js'),
];
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    for (const child of children) child.kill();
  });
}
