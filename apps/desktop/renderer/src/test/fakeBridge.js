import { vi } from 'vitest';

const ok = (data = null) => ({ ok: true, data });
export const fail = (message, fields) => ({ ok: false, error: { code: 'VALIDATION_FAILED', message, fields } });

const DEFAULT_DEFINITION = {
  method: 'GET',
  url: '',
  params: [],
  headers: [],
  auth: { type: 'NONE', token: '', username: '', password: '', keyName: '', keyValue: '', keyIn: 'HEADER' },
  body: { type: 'NONE', text: '', fields: [] },
};

export const SHOP = { id: 'shop', name: 'Shop', description: '', createdAt: '2026-01-02T03:04:05Z' };

/** Installs a preload bridge that keeps its data in memory. Collections are not told apart by project. */
export function installWorkspaceBridge({ projects = [], collections = [], requests = [], environments = [], workflows = [], captured = [] } = {}) {
  const state = {
    projects,
    collections,
    environments,
    workflows,
    captured,
    capture: {},
    requests: requests.map((request) => ({
      ...request,
      definition: { ...DEFAULT_DEFINITION, ...request.definition },
    })),
  };
  let nextId = 1;
  const newId = () => `new-${nextId++}`;
  const replace = (list, id, changes) => {
    state[list] = state[list].map((item) => (item.id === id ? { ...item, ...changes } : item));
    return ok(state[list].find((item) => item.id === id));
  };
  const without = (list, id) => {
    state[list] = state[list].filter((item) => item.id !== id);
    return ok();
  };

  const bridge = {
    state,
    backend: {
      getStatus: vi.fn(async () => ({ state: 'ready', version: '0.1.0', error: null })),
      onStatusChange: vi.fn(() => () => {}),
    },
    appearance: { setTheme: vi.fn(async () => {}) },
    projects: {
      list: vi.fn(async () => ok(state.projects)),
      create: vi.fn(async (input) => {
        state.projects = [{ ...SHOP, ...input, id: newId() }, ...state.projects];
        return ok(state.projects[0]);
      }),
    },
    collections: {
      list: vi.fn(async () => ok(state.collections)),
      create: vi.fn(async (_projectId, name) => {
        state.collections = [...state.collections, { id: newId(), name }];
        return ok(state.collections.at(-1));
      }),
      rename: vi.fn(async (id, name) => replace('collections', id, { name })),
      delete: vi.fn(async (id) => {
        state.requests = state.requests.filter(({ collectionId }) => collectionId !== id);
        return without('collections', id);
      }),
    },
    requests: {
      list: vi.fn(async () =>
        ok(state.requests.map(({ id, collectionId, name, definition }) => ({ id, collectionId, name, method: definition.method }))),
      ),
      get: vi.fn(async (id) => ok(state.requests.find((request) => request.id === id))),
      create: vi.fn(async (collectionId, { name, definition }) => {
        state.requests = [
          ...state.requests,
          { id: newId(), collectionId, name, definition: { ...DEFAULT_DEFINITION, ...definition } },
        ];
        return ok(state.requests.at(-1));
      }),
      update: vi.fn(async (id, input) => replace('requests', id, input)),
      delete: vi.fn(async (id) => without('requests', id)),
      send: vi.fn(),
    },
    environments: {
      list: vi.fn(async () => ok(state.environments)),
      create: vi.fn(async (_projectId, input) => {
        state.environments = [...state.environments, { id: newId(), ...input }];
        return ok(state.environments.at(-1));
      }),
      update: vi.fn(async (id, input) => replace('environments', id, input)),
      delete: vi.fn(async (id) => without('environments', id)),
    },
    workflows: {
      list: vi.fn(async () => ok(state.workflows.map(({ id, name }) => ({ id, name })))),
      get: vi.fn(async (id) => ok(state.workflows.find((workflow) => workflow.id === id))),
      create: vi.fn(async (_projectId, name) => {
        state.workflows = [...state.workflows, { id: newId(), name, nodes: [], edges: [], problems: [] }];
        return ok(state.workflows.at(-1));
      }),
      update: vi.fn(async (id, input) => replace('workflows', id, input)),
      delete: vi.fn(async (id) => without('workflows', id)),
    },
    capture: {
      // `state.captured` holds calls in full, as the backend gives them.
      state: vi.fn(async (after) => {
        const { running = false, wifi = false, phones = [], code = 'reqo:1:47321:secret' } = state.capture;
        const ids = state.captured.map(({ id }) => id);
        const latest = state.latestCall ?? Math.max(0, ...ids);
        return ok({
          running,
          wifi,
          port: 47321,
          pairingCode: running ? code : null,
          pairingLink: running ? `reqo://pair?c=${encodeURIComponent(code)}&n=DESK` : null,
          phones: running ? phones : [],
          first: Math.min(latest + 1, ...ids),
          latest,
          calls: state.captured
            .filter(({ id }) => id > after)
            .map(({ response, error, ...call }) => ({ ...call, status: response?.status ?? null, failed: error !== null })),
        });
      }),
      change: vi.fn(async (wanted) => {
        state.capture = { ...state.capture, ...wanted };
        return ok(null);
      }),
      resetPairing: vi.fn(async () => ok(null)),
      useCode: vi.fn(async (code) => {
        state.capture = { ...state.capture, code };
        return ok(null);
      }),
      connectAddress: vi.fn(async () => ok(null)),
      connectPhone: vi.fn(async () => ok(null)),
      disconnectPhone: vi.fn(async () => ok(null)),
      call: vi.fn(async (id) => ok(state.captured.find((call) => call.id === id))),
      calls: vi.fn(async (ids) => ok(state.captured.filter((call) => ids.includes(call.id)))),
      export: vi.fn(async () => ok(true)),
      clear: vi.fn(async () => {
        state.latestCall = Math.max(0, ...state.captured.map(({ id }) => id));
        state.captured = [];
        return ok(null);
      }),
    },
  };
  window.reqo = bridge;
  return bridge;
}
