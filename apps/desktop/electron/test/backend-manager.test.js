import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BackendManager } from '../backend-manager.js';

const FAKE = fileURLToPath(new URL('./fake-backend.js', import.meta.url));

describe('BackendManager', () => {
  let manager;

  function create({ mode = 'normal', ...options } = {}) {
    const spawned = [];
    manager = new BackendManager({
      javaPath: 'java',
      jarPath: 'app.jar',
      dataDir: 'data',
      getEncryptionKey: async () => 'test-key',
      // Real processes, with Node running the fake in place of Java running the JAR.
      spawn: (command, args, spawnOptions) => {
        spawned.push({ command, args, env: spawnOptions.env });
        return spawn(process.execPath, [FAKE], {
          ...spawnOptions,
          env: { ...spawnOptions.env, FAKE_MODE: mode },
        });
      },
      ...options,
    });
    const states = [];
    manager.on('status', ({ state }) => states.push(state));
    return { manager, spawned, states };
  }

  afterEach(() => manager.stop());

  it('starts, reports the version and serves requests', async () => {
    const { states, spawned } = create();
    await manager.start();

    expect(states).toEqual(['starting', 'ready']);
    expect(manager.status.version).toBe('9.9.9');
    expect(await manager.request('GET', '/anything')).toMatchObject({ ok: true, data: { status: 'UP' } });
    expect(spawned[0].env.FLOWFORGE_AUTH_TOKEN).toMatch(/^[0-9a-f]{64}$/);
    expect(spawned[0].env.FLOWFORGE_ENCRYPTION_KEY).toBe('test-key');
    expect(spawned[0].args.join(' ')).not.toContain(spawned[0].env.FLOWFORGE_AUTH_TOKEN);
  });

  it('starts only one process for overlapping calls', async () => {
    const { spawned } = create();
    await Promise.all([manager.start(), manager.start()]);
    expect(spawned).toHaveLength(1);
  });

  it('passes problem details through as an error result', async () => {
    create();
    await manager.start();
    expect(await manager.request('POST', '/invalid', {})).toEqual({
      ok: false,
      error: { code: 'VALIDATION_FAILED', message: 'Not valid.', fields: { name: 'Required.' } },
    });
  });

  it('stops gracefully when stdin closes, without being killed', async () => {
    const log = vi.fn();
    const { states } = create({ log });
    await manager.start();
    const { pid } = (await manager.request('GET', '/')).data;

    await manager.stop();

    expect(states.slice(-2)).toEqual(['stopping', 'stopped']);
    expect(isRunning(pid)).toBe(false);
    expect(log).not.toHaveBeenCalledWith(expect.stringContaining('forcing'));
    expect(await manager.request('GET', '/')).toMatchObject({ error: { code: 'BACKEND_UNAVAILABLE' } });
  });

  it('forces a process that ignores the shutdown request to stop', async () => {
    const { manager: stubborn } = create({ mode: 'stubborn', shutdownTimeoutMs: 200 });
    await stubborn.start();
    const { pid } = (await stubborn.request('GET', '/')).data;
    await stubborn.stop();
    expect(isRunning(pid)).toBe(false);
  });

  it('restarts after a crash with a new token', async () => {
    const { spawned } = create();
    await manager.start();
    await manager.request('GET', '/crash');

    await vi.waitFor(() => {
      expect(spawned).toHaveLength(2);
      expect(manager.status.state).toBe('ready');
    }, 5000);
    expect(spawned[1].env.FLOWFORGE_AUTH_TOKEN).not.toBe(spawned[0].env.FLOWFORGE_AUTH_TOKEN);
  });

  it('gives up after repeated crashes, then recovers on a manual restart', async () => {
    create({ maxAutoRestarts: 0 });
    await manager.start();
    await manager.request('GET', '/crash');
    await vi.waitFor(() => expect(manager.status.state).toBe('failed'), 5000);
    expect(manager.status.error).toContain('exit code 7');

    await manager.restart();
    expect(manager.status.state).toBe('ready');
  });

  it('fails when the process exits during startup', async () => {
    create({ mode: 'exit' });
    await manager.start();
    expect(manager.status).toMatchObject({ state: 'failed', error: expect.stringContaining('exit code 3') });
  });

  it('fails when the process never becomes ready', async () => {
    create({ mode: 'silent', startupTimeoutMs: 300, shutdownTimeoutMs: 200 });
    await manager.start();
    expect(manager.status).toMatchObject({ state: 'failed', error: expect.stringContaining('too long') });
  });

  it('fails clearly when Java is missing', async () => {
    create({ javaPath: 'no-such-java-binary', spawn });
    await manager.start();
    expect(manager.status).toMatchObject({ state: 'failed', error: expect.stringContaining('could not be started') });
  });

  it('fails without starting a process when the encryption key is unavailable', async () => {
    const { spawned } = create({ getEncryptionKey: async () => Promise.reject(new Error('No key.')) });
    await manager.start();
    expect(manager.status).toMatchObject({ state: 'failed', error: 'No key.' });
    expect(spawned).toHaveLength(0);
  });

  it('starts no process when stopped before the encryption key arrives', async () => {
    const { spawned } = create();
    const starting = manager.start();
    await manager.stop();
    await starting;
    expect(spawned).toHaveLength(0);
    expect(manager.status.state).toBe('stopped');
  });

  it('can be stopped while starting', async () => {
    const { states, spawned } = create({ mode: 'silent', shutdownTimeoutMs: 200 });
    const starting = manager.start();
    await vi.waitFor(() => expect(spawned).toHaveLength(1));
    await manager.stop();
    await starting;
    expect(states).toEqual(['starting', 'stopping', 'stopped']);
  });
});

function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}
