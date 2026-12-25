/**
 * Frees the disk of everything working on Hestia generates or downloads: installed dependencies,
 * builds, caches, test results, and what it leaves in Docker. Turns the local database and mailbox
 * off first.
 *
 *   pnpm clean:all
 *
 * The script is not called `clean` because `pnpm ci` runs a script of that name before it
 * installs, and installing the dependencies must never turn the database off.
 *
 * Only what is listed here is deleted. The database stays, in its Docker volume, with every account
 * and entry. So do the `.env` files, the download cache of pnpm, which every project uses, and the
 * images that containers of others need.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, renameSync, rmSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));

/** Folders that are generated wherever in the repository they appear. */
const GENERATED = new Set([
  'node_modules',
  'dist',
  '.next',
  '.turbo',
  'test-results',
  'playwright-report',
]);

const BYTES_PER_GB = 1024 ** 3;

/** One piece of Docker's build cache, as `docker buildx du` tells it. */
interface CacheRecord {
  ID: string;
  Description?: string;
  Parents?: string[] | null;
}

function generatedIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== '.git')
    .flatMap((entry) => {
      const path = join(folder, entry.name);
      return GENERATED.has(entry.name) ? [path] : generatedIn(path);
    });
}

/**
 * Deletes a folder, whole or not at all: Windows refuses to rename one with a file in use, so a
 * server left on never loses half of what it runs from.
 */
function remove(folder: string): void {
  const doomed = `${folder}.deleting`;
  // Left behind when an earlier run was interrupted.
  rmSync(doomed, { recursive: true, force: true });
  if (existsSync(folder)) {
    renameSync(folder, doomed);
    rmSync(doomed, { recursive: true });
    console.log(`Apagado: ${folder}`);
  }
}

function docker(...args: string[]): string {
  return execFileSync('docker', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 ** 2 });
}

const linesOf = (text: string) => text.split('\n').filter((line) => line.trim() !== '');

/** The local database and mailbox. Without `--volumes`, what the database holds stays. */
function cleanInfra(): void {
  // Compose skips an image that a container of another project needs, even one that is off.
  docker('compose', '-f', 'infra/compose.yaml', 'down', '--rmi', 'all');
}

/** The images that trying the production recipe on this computer leaves, unless in use. */
function cleanProductionImages(): void {
  for (const name of ['hestia-api', 'hestia-web', 'caddy:2-alpine']) {
    const users = linesOf(docker('ps', '--all', '--quiet', '--filter', `ancestor=${name}`));
    const images = new Set(linesOf(docker('image', 'ls', '--quiet', name)));
    if (images.size > 0 && users.length === 0) docker('image', 'rm', ...images);
  }
}

/** The steps that mention the folder of Hestia inside the image, and all that was built on them. */
function cleanBuildCache(): void {
  const records = linesOf(docker('buildx', 'du', '--format', 'json')).map(
    (line) => JSON.parse(line) as CacheRecord,
  );
  const ours = new Set(
    records.filter(({ Description }) => Description?.includes(' /hestia')).map(({ ID }) => ID),
  );
  let known: number;
  do {
    known = ours.size;
    for (const { ID, Parents } of records) {
      if (Parents?.some((parent) => ours.has(parent))) ours.add(ID);
    }
  } while (ours.size > known);
  if (ours.size === 0) return;
  const filter = `id~="^(${[...ours].join('|')})$"`;
  docker('buildx', 'prune', '--all', '--force', '--filter', filter);
  console.log(`Apagado: ${ours.size} pedaços do cache do Docker`);
}

function freeBytes(): number {
  const disk = statfsSync(ROOT);
  return disk.bavail * disk.bsize;
}

const failures: string[] = [];

function attempt(what: string, clean: () => void): void {
  try {
    clean();
  } catch (error) {
    failures.push(`${what}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const before = freeBytes();
attempt('Banco e e-mail locais', cleanInfra);
attempt('Imagens de produção', cleanProductionImages);
attempt('Cache do Docker', cleanBuildCache);
for (const folder of generatedIn(ROOT)) attempt(folder, () => remove(folder));
console.log(`\nLiberou ${((freeBytes() - before) / BYTES_PER_GB).toFixed(1)} GB.`);
console.log('Seus lançamentos continuam guardados. Para voltar: `pnpm install` e `pnpm dev`.');

if (failures.length > 0) {
  console.error(`\nNão deu para limpar:\n${failures.map((failure) => `  ${failure}`).join('\n')}`);
  console.error('Abra o Docker, feche o editor e o `pnpm dev`, e rode de novo.');
  process.exitCode = 1;
}
