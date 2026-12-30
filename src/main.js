import { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session } from 'electron';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createStore } from './store.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ui = path.join(here, 'ui');
const HOME = 'app://burrow/index.html';

// Tests point this at a throwaway folder so they never touch real data.
if (process.env.COIN_BURROW_DATA) app.setPath('userData', path.resolve(process.env.COIN_BURROW_DATA));
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

let win = null;

function openWindow() {
  win = new BrowserWindow({
    width: 1080, height: 820, minWidth: 380, minHeight: 480, useContentSize: false,
    backgroundColor: '#f9adbd', title: 'Coin Burrow', show: false,
    icon: path.join(ui, 'assets', 'app-icon.png'),
    // Spellcheck is off because it would download dictionaries.
    webPreferences: { preload: path.join(here, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false,
      // The song may start by itself; it is quiet and remembers being muted.
      autoplayPolicy: 'no-user-gesture-required' },
  });
  // Shown once the page has drawn itself, so the blue theme never flashes pink. The timer is a safety net.
  const reveal = () => { if (win && !win.isVisible()) win.show(); };
  ipcMain.once('ready', reveal);
  setTimeout(reveal, 4000);
  win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadURL(HOME);
}

// One copy at a time, so two windows can't overwrite each other's data.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.setAppUserModelId('com.selma001.coinburrow');
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    // Offline: anything that isn't one of the app's own files is refused.
    session.defaultSession.webRequest.onBeforeRequest((d, done) => done({ cancel: !/^(app|file|data|devtools):/.test(d.url) }));
    session.defaultSession.setPermissionRequestHandler((_w, _p, done) => done(false));
    protocol.handle('app', req => {
      const file = path.normalize(path.join(ui, decodeURIComponent(new URL(req.url).pathname)));
      if (!file.startsWith(ui + path.sep)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(file).href);
    });

    const store = createStore(app.getPath('userData'));
    ipcMain.handle('load', () => store.load());
    ipcMain.handle('save', (_e, data) => store.save(data));
    ipcMain.handle('export-csv', async (_e, csv) => {
      const { canceled, filePath } = await dialog.showSaveDialog(win, {
        title: 'Save everything as CSV', defaultPath: path.join(app.getPath('documents'), 'coin-burrow.csv'), filters: [{ name: 'CSV', extensions: ['csv'] }],
      });
      if (canceled || !filePath) return false;
      await fs.writeFile(filePath, String(csv), 'utf8');
      return true;
    });
    openWindow();
  });
}
