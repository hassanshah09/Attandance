const { app, BrowserWindow, Menu, Notification, Tray, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_CLOUD_URL = 'https://ais-pre-25j2bgxog4xvjglfjiacdd-914463891408.asia-southeast1.run.app';
const LOCAL_DEV_URL = 'http://127.0.0.1:3000';

let mainWindow = null;
let tray = null;
let bgPollTimer = null;
const alertedBgNotifIds = new Set();

function getConfigPath() {
  return path.join(app.getPath('userData'), 'markit-desktop-config.json');
}

function readConfig() {
  try {
    const raw = fs.readFileSync(getConfigPath(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeConfig(patch) {
  const prev = readConfig();
  const next = { ...prev, ...patch };
  fs.mkdirSync(path.dirname(getConfigPath()), { recursive: true });
  fs.writeFileSync(getConfigPath(), JSON.stringify(next, null, 2));
  return next;
}

function readServerUrl() {
  const parsed = readConfig();
  if (parsed.serverUrl && /^https?:\/\//i.test(parsed.serverUrl)) {
    return parsed.serverUrl.replace(/\/+$/, '');
  }
  return DEFAULT_CLOUD_URL;
}

function saveServerUrl(url) {
  const clean = String(url || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(clean)) return readServerUrl();
  writeConfig({ serverUrl: clean });
  return clean;
}

function showOsNotification(title, body) {
  if (!Notification.isSupported()) return;
  const iconPath = path.join(__dirname, 'assets', 'markit_logo.jpg');
  const notif = new Notification({
    title: String(title || 'MarkIt Alert'),
    body: String(body || ''),
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    urgency: 'critical',
  });
  notif.on('click', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
  notif.show();
}

async function pollBackgroundDeviceNotifications() {
  const cfg = readConfig();
  if (!cfg.deviceId || !cfg.userId) return;
  const baseUrl = (cfg.notifBaseUrl || readServerUrl()).replace(/\/+$/, '');
  try {
    const qs = `deviceId=${encodeURIComponent(cfg.deviceId)}&userId=${encodeURIComponent(cfg.userId)}`;
    const resp = await fetch(`${baseUrl}/api/device/notifications?${qs}`);
    if (!resp.ok) return;
    const data = await resp.json();
    if (!data || !data.authorized) return;
    if (String(data.activeUserId || '').toLowerCase() !== String(cfg.userId).toLowerCase()) return;
    const list = Array.isArray(data.notifications) ? data.notifications : [];
    for (const n of list) {
      if (!n.read && n.id && !alertedBgNotifIds.has(n.id)) {
        alertedBgNotifIds.add(n.id);
        if (alertedBgNotifIds.size > 200) {
          const first = alertedBgNotifIds.values().next().value;
          if (first) alertedBgNotifIds.delete(first);
        }
        showOsNotification(n.title || 'MarkIt School Alert', n.message || '');
      }
    }
  } catch {
    // ignore transient offline polls
  }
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

  mainWindow.on('close', (event) => {
    const cfg = readConfig();
    if (!app.isQuitting && cfg.userId && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.webContents.on('did-fail-load', (_event, errorCode) => {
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
        {
          label: 'Quit MarkIt',
          click: () => {
            app.isQuitting = true;
            app.quit();
          },
        },
      ],
    },
    { role: 'editMenu' },
    { role: 'viewMenu' },
  ]);
  Menu.setApplicationMenu(menu);
}

function setupTray() {
  const iconPath = path.join(__dirname, 'assets', 'markit_logo.jpg');
  if (!fs.existsSync(iconPath)) return;
  try {
    tray = new Tray(iconPath);
    tray.setToolTip('MarkIt School Portal — Background Notifications Active');
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'Open MarkIt Portal',
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          } else {
            createWindow();
          }
        },
      },
      { type: 'separator' },
      {
        label: 'Quit Completely',
        click: () => {
          app.isQuitting = true;
          app.quit();
        },
      },
    ]);
    tray.setContextMenu(contextMenu);
    tray.on('double-click', () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch {
    tray = null;
  }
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
ipcMain.handle('register-device-notifications', (_event, payload) => {
  if (!payload || !payload.deviceId || !payload.userId) return;
  writeConfig({
    deviceId: String(payload.deviceId),
    userId: String(payload.userId),
    notifBaseUrl: payload.apiBaseUrl ? String(payload.apiBaseUrl).replace(/\/+$/, '') : '',
  });
  void pollBackgroundDeviceNotifications();
});
ipcMain.handle('clear-device-notifications', () => {
  writeConfig({ deviceId: '', userId: '', notifBaseUrl: '' });
  alertedBgNotifIds.clear();
});
ipcMain.handle('show-notification', (_event, payload) => {
  if (payload && payload.title) {
    showOsNotification(payload.title, payload.body || '');
  }
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.markit.campus.desktop');
  setupTray();
  createWindow();

  bgPollTimer = setInterval(() => {
    void pollBackgroundDeviceNotifications();
  }, 15000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else mainWindow?.show();
  });
});

app.on('before-quit', () => {
  app.isQuitting = true;
  if (bgPollTimer) clearInterval(bgPollTimer);
});

app.on('window-all-closed', () => {
  const cfg = readConfig();
  if (process.platform !== 'darwin' && (!cfg.userId || !tray)) {
    app.quit();
  }
});
