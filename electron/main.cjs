const {
  app,
  BrowserWindow,
  Menu,
  Notification,
  Tray,
  globalShortcut,
  ipcMain,
  nativeImage,
  shell,
} = require('electron');
const path = require('node:path');

const DEV_URL = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
const SHORTCUTS = {
  toggle: 'Ctrl+Alt+P',
  reset: 'Ctrl+Alt+R',
  skip: 'Ctrl+Alt+S',
  focus: 'Ctrl+Alt+F',
};

// A small in-code tomato icon, so no external asset is needed.
const TRAY_ICON = nativeImage.createFromDataURL(
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAfElEQVR4nO3OwQmAQAxE0W1MrMJaLMO27GrFgyAiq9nMmAgTyDH5rxTN32Zc5trasDANsk5D3dcKOO4gcQ+gG3F+4AWYEddjBMCECAXcHSI3N4Adf0QIIIAA4YAvEM14CgAT8SqeAsBAmOJoRFcchXDFPRBY2AqhhTWs2QDUnO1p+P/gbgAAAABJRU5ErkJggg==',
);

let mainWindow = null;
let tray = null;
let isQuitting = false;
let hotkeysEnabled = true;
const latestState = { running: false, focusMode: false };

app.setAppUserModelId('com.local.pomodoro.focus');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => revealWindow());

  app.whenReady().then(() => {
    createWindow();
    createTray();
    registerShortcuts();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else revealWindow();
  });

  app.on('will-quit', () => globalShortcut.unregisterAll());
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1140,
    height: 880,
    minWidth: 760,
    minHeight: 680,
    backgroundColor: '#f7f4f0',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('leave-full-screen', () => sendCommand('focus-off'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  } else {
    mainWindow.loadURL(DEV_URL);
  }

  mainWindow.once('ready-to-show', () => mainWindow?.show());
}

function revealWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function toggleWindow() {
  if (!mainWindow) return;
  if (mainWindow.isVisible() && !mainWindow.isMinimized()) mainWindow.hide();
  else revealWindow();
}

function createTray() {
  tray = new Tray(TRAY_ICON);
  tray.setToolTip('Pomodoro Focus');
  tray.on('click', toggleWindow);
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Show / Hide window', click: toggleWindow },
      { type: 'separator' },
      {
        label: latestState.running ? 'Pause timer' : 'Start timer',
        click: () => sendCommand('toggle', true),
      },
      { label: 'Reset timer', click: () => sendCommand('reset', true) },
      { label: 'Skip session', click: () => sendCommand('skip', true) },
      { type: 'separator' },
      {
        label: latestState.focusMode ? 'Exit focus mode' : 'Enter focus mode',
        click: () => sendCommand('focus', true),
      },
      { type: 'separator' },
      {
        label: 'Quit Pomodoro Focus',
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    ]),
  );
}

function sendCommand(command, reveal = false) {
  const window = mainWindow || BrowserWindow.getAllWindows()[0];
  if (!window) return;
  if (reveal) revealWindow();
  window.webContents.send('app:command', command);
}

function registerShortcuts() {
  globalShortcut.unregisterAll();
  if (!hotkeysEnabled) return;

  Object.entries(SHORTCUTS).forEach(([command, accelerator]) => {
    const registered = globalShortcut.register(accelerator, () => sendCommand(command));
    if (!registered) console.warn(`Could not register global shortcut ${accelerator}`);
  });
}

ipcMain.on('app:state', (_event, state) => {
  if (!state) return;
  const running = Boolean(state.running);
  const focusMode = Boolean(state.focusMode);
  if (running !== latestState.running || focusMode !== latestState.focusMode) {
    latestState.running = running;
    latestState.focusMode = focusMode;
    updateTrayMenu();
  }
});

ipcMain.on('app:focus-mode', (_event, enabled) => {
  if (!mainWindow || mainWindow.isFullScreen() === Boolean(enabled)) return;
  mainWindow.setFullScreen(Boolean(enabled));
});

ipcMain.on('app:global-hotkeys', (_event, enabled) => {
  hotkeysEnabled = Boolean(enabled);
  registerShortcuts();
});

ipcMain.handle('app:notify', (_event, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
});

ipcMain.on('app:set-progress', (event, value) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  if (window) window.setProgressBar(typeof value === 'number' ? value : -1);
});
