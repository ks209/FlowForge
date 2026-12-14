const path = require('node:path');
const { app, BrowserWindow, Menu, ipcMain, nativeTheme, protocol, safeStorage, session } = require('electron');
const { BackendManager } = require('./backend-manager');
const { loadEncryptionKey } = require('./encryption-key');
const { registerIpc } = require('./ipc');
const { SCHEME, ORIGIN, createRendererHandler } = require('./renderer-protocol');

// Development overrides are ignored in an installed app.
const devServerUrl = app.isPackaged ? undefined : process.env.VITE_DEV_SERVER_URL;
const devUserDataDir = app.isPackaged ? undefined : process.env.FLOWFORGE_USER_DATA_DIR;
if (devUserDataDir) app.setPath('userData', path.resolve(devUserDataDir));

const rendererOrigin = devServerUrl ? new URL(devServerUrl).origin : ORIGIN;

let mainWindow = null;
let backend = null;
let backendStopped = false;

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// Two instances would run two backends against one database.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', stopBackendBeforeQuit);
  app.whenReady().then(launch);
}

function launch() {
  // The default menu's Ctrl+W closes the whole window, and Ctrl+R reloads it. macOS needs a menu for copy and paste.
  if (process.platform !== 'darwin' && !devServerUrl) Menu.setApplicationMenu(null);
  // Copying text is the only browser permission the page needs.
  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) =>
    callback(permission === 'clipboard-sanitized-write'),
  );
  protocol.handle(SCHEME, createRendererHandler(path.join(__dirname, '..', 'dist')));

  backend = new BackendManager({
    ...backendPaths(),
    getEncryptionKey: () => loadEncryptionKey(path.join(app.getPath('userData'), 'credentials.key'), safeStorage),
    log: (line) => console.log(`[backend] ${line}`),
  });
  backend.on('status', (status) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('backend:status-changed', status);
    }
  });
  registerIpc({ ipcMain, backend, nativeTheme, allowedOrigin: rendererOrigin });

  createWindow();
  backend.start();
}

function backendPaths() {
  const executable = process.platform === 'win32' ? 'java.exe' : 'java';
  const dataDir = path.join(app.getPath('userData'), 'data');
  if (app.isPackaged) {
    return {
      javaPath: path.join(process.resourcesPath, 'jre', 'bin', executable),
      jarPath: path.join(process.resourcesPath, 'backend', 'flowforge-backend.jar'),
      dataDir,
    };
  }
  const javaHome = process.env.FLOWFORGE_JAVA_HOME;
  return {
    javaPath: javaHome ? path.join(javaHome, 'bin', executable) : executable,
    jarPath: path.join(__dirname, '..', '..', 'backend', 'target', 'flowforge-backend.jar'),
    dataDir,
  };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0b0c0f' : '#eceef2',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
    },
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault());
  mainWindow.loadURL(devServerUrl ?? `${ORIGIN}/`);
}

/** Runs once all windows are closed, so cancelling a close leaves the backend running. */
function stopBackendBeforeQuit(event) {
  if (backendStopped || !backend) return;
  event.preventDefault();
  backend.stop().finally(() => {
    backendStopped = true;
    app.quit();
  });
}
