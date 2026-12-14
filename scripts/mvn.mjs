// Runs the Maven wrapper in apps/backend with a Java 21 JDK, whatever the default Java is. With -f it builds another project.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { requireJavaHome } from './java.mjs';

const windows = process.platform === 'win32';
const backendDir = fileURLToPath(new URL('../apps/backend', import.meta.url));
if (!process.argv.includes('-f')) refuseWhileRunning(`${backendDir}/target/flowforge-backend.jar`);

const javaHome = requireJavaHome();
console.log(`Using Java from ${javaHome}`);

const result = spawnSync(windows ? '.\\mvnw.cmd' : './mvnw', process.argv.slice(2), {
  cwd: backendDir,
  env: { ...process.env, JAVA_HOME: javaHome },
  stdio: 'inherit',
  shell: windows, // .cmd files cannot be spawned directly
});
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);

/** Maven would damage the JAR of a running app. Windows does not rename a file that is in use, so that tells. */
function refuseWhileRunning(jar) {
  if (!windows || !fs.existsSync(jar)) return;
  try {
    fs.renameSync(jar, `${jar}.check`);
  } catch {
    console.error('FlowForge is running from this folder. Close it, then try again.');
    process.exit(1);
  }
  fs.renameSync(`${jar}.check`, jar);
}
