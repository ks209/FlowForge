const { contextBridge, ipcRenderer } = require('electron');

const operation = (channel) => (...args) => ipcRenderer.invoke(channel, ...args);

// The renderer's whole view of the system. Each entry is one fixed operation: there is no way to
// name a channel, URL or file from the page, and the backend address and token never reach it.
contextBridge.exposeInMainWorld('reqo', {
  backend: {
    getStatus: operation('backend:status'),
    restart: operation('backend:restart'),
    onStatusChange: (callback) => {
      const listener = (_event, status) => callback(status);
      ipcRenderer.on('backend:status-changed', listener);
      return () => ipcRenderer.removeListener('backend:status-changed', listener);
    },
  },
  appearance: {
    setTheme: operation('appearance:set-theme'),
  },
  projects: {
    list: operation('projects:list'),
    create: operation('projects:create'),
  },
  collections: {
    list: operation('collections:list'),
    create: operation('collections:create'),
    rename: operation('collections:rename'),
    delete: operation('collections:delete'),
  },
  requests: {
    list: operation('requests:list'),
    get: operation('requests:get'),
    create: operation('requests:create'),
    update: operation('requests:update'),
    delete: operation('requests:delete'),
    send: operation('requests:send'),
  },
  environments: {
    list: operation('environments:list'),
    create: operation('environments:create'),
    update: operation('environments:update'),
    delete: operation('environments:delete'),
  },
  workflows: {
    list: operation('workflows:list'),
    get: operation('workflows:get'),
    create: operation('workflows:create'),
    update: operation('workflows:update'),
    delete: operation('workflows:delete'),
  },
  capture: {
    state: operation('capture:state'),
    change: operation('capture:change'),
    resetPairing: operation('capture:reset-pairing'),
    useCode: operation('capture:use-code'),
    connectAddress: operation('capture:connect-address'),
    connectPhone: operation('capture:connect-phone'),
    disconnectPhone: operation('capture:disconnect-phone'),
    call: operation('capture:call'),
    clear: operation('capture:clear'),
    calls: operation('capture:calls'),
    export: operation('capture:export'),
  },
});
