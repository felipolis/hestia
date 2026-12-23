// Starts what Hestia runs on and leaves it ready: databases, roles and tables.
// Every step may run again over what is already there.
import { execFileSync, execSync } from 'node:child_process';

function compose(...args: string[]): void {
  execFileSync('docker', ['compose', '-f', 'infra/compose.yaml', ...args], { stdio: 'inherit' });
}

compose('up', '--detach', '--wait', 'postgres', 'mailpit');
compose(
  ...['exec', '-T', 'postgres', 'psql', '--username=postgres', '--quiet'],
  ...['--set=ON_ERROR_STOP=1', '--file=/setup/create-databases.sql'],
);
execSync('pnpm --filter @hestia/api migrate', { stdio: 'inherit' });
