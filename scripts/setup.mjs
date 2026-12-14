// Installs npm dependencies. npm silently skips native packages that its own Node version does not
// support, so when npm runs on an older Node this uses the version pinned in package.json instead.
import { execSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { devDependencies } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

// Ask npm: this script may be running on the pinned Node while npm itself uses the system one.
const npmNode = JSON.parse(execSync('npm version --json', { cwd: root, encoding: 'utf8' })).node;
const command =
  Number(npmNode.split('.')[0]) >= 24
    ? 'npm install'
    : `npx --yes --package=node@${devDependencies.node} --package=npm@11 --call "npm install"`;
console.log(`npm runs on Node ${npmNode}. Running: ${command}`);
process.exit(spawnSync(command, { cwd: root, stdio: 'inherit', shell: true }).status ?? 1);
