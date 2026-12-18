import { readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const NOT_RUNNING =
  'Reqo is not open, or AI assistants are not allowed in. Open Reqo, then turn on "Let AI assistants use Reqo" in Settings.';

/** Where Reqo writes how to reach it, while assistants are allowed in. */
export function connectionFiles(env = process.env, platform = process.platform, home = os.homedir()) {
  if (env.REQO_AGENT_FILE) return [env.REQO_AGENT_FILE];
  const base =
    platform === 'win32'
      ? (env.APPDATA ?? path.join(home, 'AppData', 'Roaming'))
      : platform === 'darwin'
        ? path.join(home, 'Library', 'Application Support')
        : (env.XDG_CONFIG_HOME ?? path.join(home, '.config'));
  // Data of the app before it was renamed stays where it was when it could not be moved.
  return ['Reqo', 'FlowForge'].map((folder) => path.join(base, folder, 'agent.json'));
}

export class ReqoError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

/**
 * Calls an operation of the running Reqo. The file is read at every call, as Reqo makes a new port and token each time
 * it starts.
 */
export function createClient({ files = connectionFiles(), fetch = globalThis.fetch, timeoutMs = 120_000 } = {}) {
  async function locate() {
    for (const file of files) {
      try {
        const { port, token } = JSON.parse(await readFile(file, 'utf8'));
        if (Number.isInteger(port) && typeof token === 'string') return { port, token };
      } catch {
        // Not there: try the next one.
      }
    }
    throw new ReqoError(NOT_RUNNING, 'NOT_RUNNING');
  }

  return async function call(operation, ...args) {
    const { port, token } = await locate();
    let response;
    try {
      response = await fetch(`http://127.0.0.1:${port}/call`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation, args }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (error.name === 'TimeoutError') throw new ReqoError('Reqo did not answer in time.', 'TIMEOUT');
      throw new ReqoError(NOT_RUNNING, 'NOT_RUNNING');
    }
    const result = await response.json().catch(() => null);
    if (!result) throw new ReqoError(`Reqo answered with status ${response.status}.`, 'BAD_RESPONSE');
    if (!result.ok) {
      const { code = 'FAILED', message = 'Reqo could not do that.', fields } = result.error ?? {};
      const details = fields ? ` ${Object.entries(fields).map(([name, text]) => `${name}: ${text}`).join('; ')}` : '';
      throw new ReqoError(`${message}${details}`, code);
    }
    return result.data;
  };
}
