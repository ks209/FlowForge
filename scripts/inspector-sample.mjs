// Runs the inspector's sample app, to try the inspector without a phone: npm run inspector:sample -- "<pairing code>"
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireJavaHome } from './java.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const target = path.join(root, 'packages/inspector/sample/target');

if (!fs.existsSync(path.join(target, 'lib'))) {
  const build = ['-B', '-ntp', '-q', '-f', '../../packages/inspector/pom.xml', 'package', '-DskipTests'];
  const { status } = spawnSync(process.execPath, [path.join(root, 'scripts/mvn.mjs'), ...build], { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}
const classpath = [path.join(target, 'classes'), path.join(target, 'lib', '*')].join(path.delimiter);
const java = path.join(requireJavaHome(), 'bin', 'java');
const app = spawn(java, ['-cp', classpath, 'com.flowforge.inspector.sample.SampleApp', ...process.argv.slice(2)], { stdio: 'inherit' });
app.on('exit', (code) => process.exit(code ?? 1));
process.on('SIGTERM', () => app.kill());
