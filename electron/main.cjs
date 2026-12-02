const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');

// Ensure single instance of the application
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

// App metadata
app.setName('برنامج المحاسبة للمطابع');

let mainWindow = null;

function createMainWindow() {
  const isDev = !app.isPackaged && process.env.NODE_ENV !== 'production';

  const iconPath = process.platform === 'win32'
    ? path.join(__dirname, '../build/icon.ico')
    : path.join(__dirname, '../build/icon.png');

  mainWindow = new BrowserWindow({
    title: 'برنامج المحاسبة للمطابع | إدارة أسهل .. أرباح أكبر',
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#090d16',
    show: false, // Show when ready to prevent visual flicker
    icon: iconPath,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  // Smooth window presentation
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  // Security: Prevent navigation to untrusted external sites inside the app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:') || url.startsWith('http:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const isDevUrl = url.includes('localhost:3000') || url.includes('127.0.0.1:3000');
    if (!url.startsWith('file:') && !isDevUrl) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  // Load production bundle or development server
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (isDev && devServerUrl) {
    mainWindow.loadURL(devServerUrl).catch((err) => {
      console.warn('Failed to load dev server, falling back to dist/index.html:', err);
      mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// When a second instance is launched, focus the existing main window
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Safe IPC Handlers for Windows platform features
ipcMain.handle('app:get-version', () => app.getVersion());
ipcMain.handle('app:get-platform', () => process.platform);
ipcMain.handle('app:print', async (_event, options) => {
  if (!mainWindow) return false;
  return new Promise((resolve) => {
    mainWindow.webContents.print(
      {
        silent: options?.silent || false,
        printBackground: true,
        deviceName: options?.deviceName || '',
        ...options,
      },
      (success, failureReason) => {
        if (!success) console.warn('Print failure reason:', failureReason);
        resolve(success);
      }
    );
  });
});
