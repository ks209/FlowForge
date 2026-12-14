import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { requireJavaHome } from './java.mjs';

const desktopDir = fileURLToPath(new URL('../apps/desktop', import.meta.url));
const requireFromDesktop = createRequire(new URL('../apps/desktop/package.json', import.meta.url));

export function requireBuilt(path, command) {
  if (!existsSync(fileURLToPath(new URL(`../${path}`, import.meta.url)))) {
    console.error(`${path} is missing. Run "${command}" first.`);
    process.exit(1);
  }
}

/** Starts the desktop app and resolves with its exit code. */
export function runElectron(extraEnv = {}) {
  const env = { ...process.env, FLOWFORGE_JAVA_HOME: requireJavaHome(), ...extraEnv };
  // Some editors export this, and it would make Electron run as plain Node.
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(requireFromDesktop('electron'), [desktopDir], { env, stdio: 'inherit' });
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code) => resolve(code ?? 1));
  });
}
