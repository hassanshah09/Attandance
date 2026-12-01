const { app, BrowserWindow, Menu, Notification, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_CLOUD_URL = 'https://ais-pre-25j2bgxog4xvjglfjiacdd-914463891408.asia-southeast1.run.app';
const LOCAL_DEV_URL = 'http://127.0.0.1:3000';

let mainWindow = null;

function getConfigPath() {
  return path.join(app.getPath('userData'), 'markit-desktop-config.json');
}

function readServerUrl() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed.serverUrl && /^https?:\/\//i.test(parsed.serverUrl)) {
      return parsed.serverUrl.replace(/\/+$/, '');
    }
  } catch {
    // ignore first run
  }
  return DEFAULT_CLOUD_URL;
}

function saveServerUrl(url) {
  const clean = String(url || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(clean)) return readServerUrl();
  fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
  fs.writeFileSync(getConfigPath(), JSON.stringify({ serverUrl: clean }, null, 2));
  return clean;
}

function loadTarget(url) {
  if (!mainWindow) return;
  mainWindow.loadURL(url).catch(() => {
    mainWindow.loadFile(path.join(__dirname, 'offline.html'));
  });
}

function createWindow() {
  const iconPath = path.join(__dirname, 'assets', 'markit_logo.jpg');
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: 'MarkIt — Campus Attendance Portal',
    icon: iconPath,
    backgroundColor: '#091d4a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const serverUrl = readServerUrl();
  loadTarget(serverUrl);

  mainWindow.webContents.on('did-fail-load', (_event, errorCode) => {
    // Show offline/server-switcher view if server is unreachable (-102, -105, -106, etc.)
    if (errorCode !== -3) {
      mainWindow.loadFile(path.join(__dirname, 'offline.html'));
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://accounts.google.com') || url.includes('firebaseapp.com')) {
      return { action: 'allow' };
    }
    shell.openExternal(url);
    return { action: 'deny' };
  });

  const menu = Menu.buildFromTemplate([
    {
      label: 'MarkIt',
      submenu: [
        {
          label: 'Reload Portal',
          accelerator: 'CmdOrCtrl+R',
          click: () => loadTarget(readServerUrl()),
        },
        {
          label: 'Switch to Cloud Server',
          click: () => {
            const next = saveServerUrl(DEFAULT_CLOUD_URL);
            loadTarget(next);
          },
        },
        {
          label: 'Switch to Local PC Server (127.0.0.1:3000)',
          click: () => {
            const next = saveServerUrl(LOCAL_DEV_URL);
            loadTarget(next);
          },
        },
        {
          label: 'Change Server Settings',
          click: () => mainWindow.loadFile(path.join(__dirname, 'offline.html')),
        },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    { role: 'viewMenu' },
  ]);
  Menu.setApplicationMenu(menu);
}

ipcMain.handle('get-server-url', () => readServerUrl());
ipcMain.handle('set-server-url', (_event, url) => {
  const saved = saveServerUrl(url);
  loadTarget(saved);
  return saved;
});
ipcMain.handle('retry-load', () => {
  loadTarget(readServerUrl());
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.markit.campus.desktop');
  createWindow();

  if (Notification.isSupported()) {
    // Native desktop notifications enabled for MarkIt alerts
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
