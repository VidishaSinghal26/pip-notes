const { app, BrowserWindow, globalShortcut, ipcMain, Tray, Menu, Notification, nativeImage, screen } = require('electron');
const fs = require('fs');
const path = require('path');

let win, tray, fullHeight = null;
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);

// Returns true when recent cursor points form one roughly closed circle
function isCircle(pts) {
  let turn = 0;
  for (let i = pts.length - 1, prev = null; i > 0; i--) {
    const a = pts[i - 1], b = pts[i];
    const dir = Math.atan2(b.y - a.y, b.x - a.x);
    if (prev !== null) {
      let d = prev - dir;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(d) > 2) return false;          // sharp reversal, not a circle
      turn += d;
    }
    prev = dir;
    if (Math.abs(turn) > 5.2) {                    // about 300 degrees
      const loop = pts.slice(i - 1);
      const xs = loop.map(p => p.x), ys = loop.map(p => p.y);
      const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
      const end = pts[pts.length - 1];
      const gap = Math.hypot(end.x - a.x, end.y - a.y);
      return Math.min(w, h) > 80 && Math.min(w, h) / Math.max(w, h) > 0.4 && gap < Math.max(w, h) * 0.7;
    }
  }
  return false;
}

function start() {
  app.setAppUserModelId(app.isPackaged ? 'com.pipnotes.app' : process.execPath);
  const file = path.join(app.getPath('userData'), 'window.json');
  let b = { width: 340, height: 400 };
  try {
    const s = JSON.parse(fs.readFileSync(file));
    // ignore a saved position on a monitor that is no longer connected
    const seen = screen.getAllDisplays().some(({ workArea: a }) =>
      s.x >= a.x - 50 && s.x < a.x + a.width - 50 && s.y >= a.y && s.y < a.y + a.height - 40);
    b = seen ? s : { width: s.width, height: s.height };
  } catch {}

  win = new BrowserWindow({
    ...b, minWidth: 280, minHeight: 240, frame: false, alwaysOnTop: true,
    maximizable: false, fullscreenable: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile('index.html');
  win.on('close', () => {
    const now = win.getBounds();
    if (fullHeight) now.height = fullHeight;
    fs.writeFileSync(file, JSON.stringify(now));
  });

  const toggle = () => win.isVisible() ? win.hide() : win.show();
  globalShortcut.register('CommandOrControl+Shift+N', toggle);

  const dot = Buffer.alloc(16 * 16 * 4);
  for (let i = 0; i < dot.length; i += 4) dot.set([80, 140, 40, 255], i);
  tray = new Tray(nativeImage.createFromBitmap(dot, { width: 16, height: 16 }));
  tray.setToolTip('PIP Notes');
  tray.on('click', toggle);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Show or hide', click: toggle },
    { label: 'Start with computer', type: 'checkbox', enabled: app.isPackaged,
      checked: app.getLoginItemSettings().openAtLogin,
      click: item => app.setLoginItemSettings({ openAtLogin: item.checked }) },
    { label: 'Quit', click: () => app.quit() }
  ]));

  ipcMain.on('opacity', (e, v) => win.setOpacity(v));
  ipcMain.on('hide', () => win.hide());
  ipcMain.on('collapse', (e, on) => {
    const [w, h] = win.getSize();
    if (on) { fullHeight = h; win.setMinimumSize(280, 36); win.setSize(w, 36); }
    else if (fullHeight) { win.setSize(w, fullHeight); win.setMinimumSize(280, 240); fullHeight = null; }
  });
  ipcMain.on('remind', (e, text) => {
    new Notification({ title: 'PIP Notes reminder', body: text }).show();
    win.show();
  });
  app.on('second-instance', () => win.show());

  // Draw a circle with the mouse or touchpad to hide the notes
  let pts = [], lastMove = 0;
  const timer = setInterval(() => {
    if (win.isDestroyed()) return;
    const p = screen.getCursorScreenPoint(), now = Date.now(), last = pts[pts.length - 1];
    if (!win.isVisible() || now - lastMove > 250) pts = [];
    if (last && Math.hypot(p.x - last.x, p.y - last.y) < 8) return;
    lastMove = now;
    pts = [...pts.filter(q => now - q.t < 1500), { x: p.x, y: p.y, t: now }];
    if (win.isVisible() && isCircle(pts)) { pts = []; win.hide(); }
  }, 30);
  win.on('closed', () => clearInterval(timer));
}

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());