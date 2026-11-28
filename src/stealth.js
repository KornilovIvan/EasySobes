// Overlay window: click-through, opacity, saved bounds, and a capture of what
// screen-share viewers see in this window's rectangle.
const { screen } = require('electron');
const fs = require('fs');
const path = require('path');

const MIN_OPACITY = 0.3;
const MAX_OPACITY = 1.0;
const STEP = 0.1;
const MIN_W = 240;
const MIN_H = 160;

module.exports = function setupStealth({ win, app, globalShortcut, ipcMain, getSources }) {
  const STATE_FILE = path.join(app.getPath('userData'), 'window-state.json');
  let clickThrough = false;
  let opacity = 1.0;
  let saveTimer = null;

  const alive = () => win && !win.isDestroyed();
  const round1 = (n) => Math.round(n * 10) / 10;
  const clampOpacity = (n) => round1(Math.min(MAX_OPACITY, Math.max(MIN_OPACITY, n)));

  function readState() {
    try {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) || {};
    } catch {
      return {};
    }
  }

  function writeState() {
    if (!alive()) return;
    try {
      const state = { opacity, clickThrough, bounds: win.getBounds() };
      fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
      fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
    } catch (err) {
      console.error('[stealth] failed to save window state:', err.message);
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeState, 500);
  }

  function fitToScreen(bounds) {
    const display = screen.getDisplayMatching(bounds);
    const wa = display.workArea;
    const width = Math.max(MIN_W, Math.min(bounds.width, wa.width));
    const height = Math.max(MIN_H, Math.min(bounds.height, wa.height));
    const x = Math.min(Math.max(bounds.x, wa.x), wa.x + wa.width - width);
    const y = Math.min(Math.max(bounds.y, wa.y), wa.y + wa.height - height);
    return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
  }

  function keepOnScreen() {
    if (!alive()) return;
    const current = win.getBounds();
    const fitted = fitToScreen(current);
    if (
      fitted.x !== current.x ||
      fitted.y !== current.y ||
      fitted.width !== current.width ||
      fitted.height !== current.height
    ) {
      win.setBounds(fitted);
    }
  }

  function notify(message) {
    if (!alive()) return;
    const payload = { clickThrough, opacity };
    if (message) payload.message = String(message);
    win.webContents.send('stealth-status', payload);
  }

  function applyClickThrough() {
    if (!alive()) return;
    if (clickThrough) win.setIgnoreMouseEvents(true, { forward: true });
    else win.setIgnoreMouseEvents(false);
  }

  function toggleClickThrough() {
    if (!alive()) return;
    clickThrough = !clickThrough;
    applyClickThrough();
    notify(clickThrough ? 'Click-through ON (⌘⇧T to exit)' : 'Click-through OFF');
    writeState();
  }

  function changeOpacity(delta) {
    if (!alive()) return;
    opacity = clampOpacity(opacity + delta);
    win.setOpacity(opacity);
    notify(`Opacity ${Math.round(opacity * 100)}%`);
    writeState();
  }

  async function stealthCheck() {
    if (!alive()) throw new Error('Window not available');
    if (typeof getSources !== 'function') throw new Error('Screen capture is not available');
    const bounds = win.getBounds();
    const display = screen.getDisplayMatching(bounds);
    const sf = display.scaleFactor || 1;
    const sources = await getSources({
      types: ['screen'],
      thumbnailSize: {
        width: Math.round(display.size.width * sf),
        height: Math.round(display.size.height * sf),
      },
    });
    const source = sources.find((s) => s.display_id === String(display.id)) || sources[0];
    if (!source || source.thumbnail.isEmpty()) {
      throw new Error('No screen capture available. Grant Screen Recording permission in System Settings.');
    }
    const thumb = source.thumbnail;
    const size = thumb.getSize();
    const sx = size.width / display.size.width;
    const sy = size.height / display.size.height;
    const relX = Math.max(0, bounds.x - display.bounds.x);
    const relY = Math.max(0, bounds.y - display.bounds.y);
    const relW = Math.min(bounds.width, display.bounds.width - relX);
    const relH = Math.min(bounds.height, display.bounds.height - relY);
    const rect = {
      x: Math.max(0, Math.round(relX * sx)),
      y: Math.max(0, Math.round(relY * sy)),
      width: Math.round(relW * sx),
      height: Math.round(relH * sy),
    };
    rect.width = Math.max(1, Math.min(rect.width, size.width - rect.x));
    rect.height = Math.max(1, Math.min(rect.height, size.height - rect.y));
    const crop = thumb.crop(rect);
    return {
      dataUrl: crop.toDataURL(),
      bounds,
      display: { id: display.id, bounds: display.bounds, scaleFactor: sf },
      crop: rect,
    };
  }

  const saved = readState();
  if (typeof saved.opacity === 'number' && Number.isFinite(saved.opacity)) {
    opacity = clampOpacity(saved.opacity);
  }
  win.setOpacity(opacity);
  clickThrough = saved.clickThrough === true;
  applyClickThrough();
  const b = saved.bounds;
  if (b && [b.x, b.y, b.width, b.height].every((n) => Number.isFinite(n))) {
    try {
      win.setBounds(fitToScreen(b));
    } catch (err) {
      console.error('[stealth] failed to restore bounds:', err.message);
    }
  }

  win.on('moved', scheduleSave);
  win.on('resized', scheduleSave);
  win.on('move', scheduleSave);
  win.on('resize', scheduleSave);
  win.on('close', () => {
    clearTimeout(saveTimer);
    writeState();
  });
  win.webContents.on('did-finish-load', () => notify());

  const onDisplayChange = () => {
    keepOnScreen();
    scheduleSave();
  };
  screen.on('display-metrics-changed', onDisplayChange);
  screen.on('display-added', onDisplayChange);
  screen.on('display-removed', onDisplayChange);
  win.on('closed', () => {
    screen.removeListener('display-metrics-changed', onDisplayChange);
    screen.removeListener('display-added', onDisplayChange);
    screen.removeListener('display-removed', onDisplayChange);
  });

  ipcMain.handle('stealth-check', () => stealthCheck());
  ipcMain.handle('stealth-get-status', () => ({ clickThrough, opacity }));

  const reg = (accel, fn) => {
    if (!globalShortcut.register(accel, fn)) console.warn(`[stealth] could not register ${accel}`);
  };
  reg('CommandOrControl+Shift+T', toggleClickThrough);
  reg('CommandOrControl+Shift+O', () => changeOpacity(-STEP));
  reg('CommandOrControl+Shift+P', () => changeOpacity(STEP));
};
