/**
 * FruityTimer — Electron main process
 * --------------------------------------
 * Two windows:
 *  - widgetWin   : frameless, transparent, always-on-top floating overlay
 *                  (only the fruit widget is rendered there, so it can be
 *                  dragged anywhere on the desktop, across monitors).
 *  - settingsWin : a normal, resizable / maximizable / fullscreenable window
 *                  with the responsive settings UI.
 *
 * Both windows share state through a tiny relay IPC channel ("bridge:send").
 */
const {
  app,
  BrowserWindow,
  ipcMain,
  screen,
  Notification,
  Tray,
  Menu,
  nativeImage,
  globalShortcut,
  shell,
} = require("electron");
const path = require("path");
const fs = require("fs");

/** Product identity — keep in sync with src/lib/app.ts */
const APP_NAME = "FruityTimer";
const APP_TITLE = `\u{1F353} ${APP_NAME}`;
const LEGACY_PRODUCT_NAME = "Fruit Pomodoro";

/* keep in sync with WIDGET_MIN_W / WIDGET_MAX_W in src/lib/storage.ts */
const MIN_W = 88;
const MAX_W = 520;
const BASE_W = 320;
const BASE_H = 470;
const SETTINGS_MIN_W = 460;
const SETTINGS_MIN_H = 440;
const CONFIG_FILE = () => path.join(app.getPath("userData"), "widget-state.json");

/** The rename changed the userData folder; fall back to the pre-rename file. */
function legacyConfigFile() {
  try {
    return path.join(
      path.dirname(app.getPath("userData")),
      LEGACY_PRODUCT_NAME,
      "widget-state.json",
    );
  } catch {
    return null;
  }
}

/** Single instance lock — a second launch just reveals the widget. */
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (widgetWin) {
      widgetWin.show();
      widgetWin.focus();
    }
  });
}

let widgetWin = null;
let settingsWin = null;
let tray = null;
let quitting = false;
let dragOffset = null;
let stateCache = null;

/* Linux compositors: these switches make transparent windows actually work. */
if (process.platform === "linux") {
  app.commandLine.appendSwitch("enable-transparent-visuals");
  app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
  app.commandLine.appendSwitch("disable-gpu-compositing");
  app.commandLine.appendSwitch("disable-features", "WindowsScrollingPersonality");
}

function readStateFile() {
  for (const file of [CONFIG_FILE(), legacyConfigFile()]) {
    if (!file) continue;
    try {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {
      /* try the next candidate */
    }
  }
  return {};
}

function readState() {
  if (!stateCache) stateCache = readStateFile();
  return stateCache;
}

function writeState(patch) {
  stateCache = { ...readState(), ...patch };
  try {
    fs.writeFileSync(CONFIG_FILE(), JSON.stringify(stateCache, null, 2));
  } catch {
    /* userData may be read-only during early boot */
  }
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function loadView(win, view) {
  if (!app.isPackaged) {
    const url = process.env.VITE_DEV_SERVER_URL || "http://localhost:5173";
    win.loadURL(`${url}/?view=${view}`);
  } else {
    win.loadFile(path.join(__dirname, "..", "dist", "index.html"), { query: { view } });
  }
}

const webPreferences = {
  preload: path.join(__dirname, "preload.cjs"),
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: false,
  backgroundThrottling: false, // keep the countdown accurate when blurred
  spellcheck: false,
};

/* ------------------------------------------------------------------ *
 *  Floating widget window (the overlay)
 * ------------------------------------------------------------------ */
function createWidgetWindow() {
  if (widgetWin && !widgetWin.isDestroyed()) {
    widgetWin.show();
    widgetWin.focus();
    return;
  }
  const state = readState();
  const { workArea } = screen.getPrimaryDisplay();
  const width = clamp(state.width || BASE_W, MIN_W, MAX_W);
  const height = clamp(state.height || BASE_H, 120, 1400);

  widgetWin = new BrowserWindow({
    width,
    height,
    x: Number.isFinite(state.x) ? state.x : workArea.x + workArea.width - width - 48,
    y: Number.isFinite(state.y) ? state.y : workArea.y + Math.round(workArea.height * 0.16),
    minWidth: MIN_W,
    minHeight: 120,
    maxWidth: MAX_W,
    maxHeight: 1400,
    frame: false, // no native title bar  -> frameless
    transparent: true, // alpha window      -> fruit floats on the desktop
    hasShadow: false,
    resizable: true,
    movable: true,
    skipTaskbar: true,
    fullscreenable: false,
    maximizable: false,
    show: false,
    backgroundColor: "#00000000",
    icon: path.join(__dirname, "icon.png"),
    title: APP_TITLE,
    webPreferences,
  });

  widgetWin.setAlwaysOnTop(state.alwaysOnTop !== false, "screen-saver");
  widgetWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  loadView(widgetWin, "widget");
  widgetWin.once("ready-to-show", () => widgetWin && widgetWin.show());

  // remember geometry
  const persist = () => {
    if (!widgetWin || widgetWin.isDestroyed()) return;
    const [x, y] = widgetWin.getPosition();
    const [w, h] = widgetWin.getSize();
    writeState({ x, y, width: w, height: h });
  };
  widgetWin.on("moved", persist);
  widgetWin.on("resized", persist);

  // closing hides to tray instead of quitting (Windows/Linux convention)
  widgetWin.on("close", (e) => {
    if (!quitting) {
      e.preventDefault();
      widgetWin && widgetWin.hide();
    }
  });

  widgetWin.on("closed", () => {
    widgetWin = null;
  });
}

/* ------------------------------------------------------------------ *
 *  Settings window (normal, responsive, resizable / maximizable)
 * ------------------------------------------------------------------ */
function createSettingsWindow() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    if (settingsWin.isMinimized()) settingsWin.restore();
    settingsWin.show();
    settingsWin.focus();
    return settingsWin;
  }

  const state = readState();
  const saved = state.settingsBounds || {};
  const { workArea } = screen.getPrimaryDisplay();
  const width = clamp(Number(saved.width) || 1000, SETTINGS_MIN_W, Math.max(SETTINGS_MIN_W, workArea.width));
  const height = clamp(Number(saved.height) || 760, SETTINGS_MIN_H, Math.max(SETTINGS_MIN_H, workArea.height));

  settingsWin = new BrowserWindow({
    width,
    height,
    x: Number.isFinite(saved.x) ? saved.x : Math.round(workArea.x + (workArea.width - width) / 2),
    y: Number.isFinite(saved.y) ? saved.y : Math.round(workArea.y + (workArea.height - height) / 2),
    minWidth: SETTINGS_MIN_W,
    minHeight: SETTINGS_MIN_H,
    frame: true,
    transparent: false,
    resizable: true,
    movable: true,
    minimizable: true,
    maximizable: true,
    fullscreenable: true,
    show: false,
    title: `${APP_NAME} — Settings`,
    icon: path.join(__dirname, "icon.png"),
    autoHideMenuBar: true,
    backgroundColor: "#0b0d14",
    webPreferences,
  });

  loadView(settingsWin, "settings");
  settingsWin.once("ready-to-show", () => settingsWin && settingsWin.show());

  const persist = () => {
    if (!settingsWin || settingsWin.isDestroyed()) return;
    if (settingsWin.isMinimized() || settingsWin.isMaximized() || settingsWin.isFullScreen()) return;
    writeState({ settingsBounds: settingsWin.getBounds() });
  };
  settingsWin.on("moved", persist);
  settingsWin.on("resized", persist);

  settingsWin.on("close", (e) => {
    if (!quitting) {
      e.preventDefault();
      settingsWin && settingsWin.hide();
    }
  });

  settingsWin.on("closed", () => {
    settingsWin = null;
  });

  return settingsWin;
}

function sendTo(win, ...args) {
  if (win && !win.isDestroyed()) win.webContents.send(...args);
}

/* ------------------------------------------------------------------ *
 *  IPC surface (mirrors the DesktopBridge type in src/lib/desktop.ts)
 * ------------------------------------------------------------------ */
ipcMain.on("app:version", (e) => {
  e.returnValue = app.getVersion();
});

ipcMain.on("win:move", (_e, dx, dy) => {
  if (!widgetWin) return;
  const [x, y] = widgetWin.getPosition();
  widgetWin.setPosition(Math.round(x + Number(dx || 0)), Math.round(y + Number(dy || 0)));
});

/* Drag the floating overlay using the real cursor position. Using clientX/Y
   deltas breaks as soon as the native window itself moves under the pointer. */
ipcMain.on("win:drag-start", (e, sx, sy) => {
  if (!widgetWin || widgetWin.isDestroyed() || e.sender !== widgetWin.webContents) return;
  const cursor = Number.isFinite(sx) && Number.isFinite(sy)
    ? { x: sx, y: sy }
    : screen.getCursorScreenPoint();
  const [x, y] = widgetWin.getPosition();
  dragOffset = { x: cursor.x - x, y: cursor.y - y };
});

ipcMain.on("win:drag-move", (e, sx, sy) => {
  if (!widgetWin || widgetWin.isDestroyed() || !dragOffset) return;
  if (e.sender !== widgetWin.webContents) return;
  const cursor = Number.isFinite(sx) && Number.isFinite(sy)
    ? { x: sx, y: sy }
    : screen.getCursorScreenPoint();
  widgetWin.setPosition(Math.round(cursor.x - dragOffset.x), Math.round(cursor.y - dragOffset.y));
});

ipcMain.on("win:drag-end", () => {
  dragOffset = null;
});

ipcMain.on("win:resize", (_e, w, h) => {
  if (!widgetWin || widgetWin.isDestroyed()) return;
  const width = clamp(Number(w) || MIN_W, MIN_W, MAX_W);
  const height = clamp(Number(h) || BASE_H, 120, 1400);
  const [x, y] = widgetWin.getPosition();
  widgetWin.setBounds({
    x,
    y,
    width: Math.round(width),
    height: Math.round(height),
  });
});

ipcMain.on("win:always-on-top", (_e, v) => {
  if (!widgetWin || widgetWin.isDestroyed()) return;
  widgetWin.setAlwaysOnTop(!!v, "screen-saver");
  writeState({ alwaysOnTop: !!v });
});

ipcMain.on("win:minimize", () => widgetWin && widgetWin.minimize());
ipcMain.on("win:close", () => widgetWin && widgetWin.hide());

ipcMain.on("ui:open-settings", () => createSettingsWindow());
ipcMain.on("settings:close", () => settingsWin && settingsWin.hide());

ipcMain.on("ui:open-support", () => {
  const existed = settingsWin && !settingsWin.isDestroyed();
  createSettingsWindow();
  const deliver = () => sendTo(settingsWin, "command", "support");
  if (existed && !settingsWin.webContents.isLoading()) deliver();
  else settingsWin.webContents.once("did-finish-load", deliver);
});

ipcMain.on("app:quit", () => {
  quitting = true;
  app.quit();
});

ipcMain.on("shell:open-external", (_e, url) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) shell.openExternal(url);
});

ipcMain.handle("app:notify", (_e, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title: String(title || APP_TITLE), body: String(body || ""), silent: true }).show();
  }
});

/* Relay state/timer messages between the widget and settings windows. */
ipcMain.on("bridge:send", (event, channel, data) => {
  if (typeof channel !== "string") return;
  for (const w of [widgetWin, settingsWin]) {
    if (!w || w.isDestroyed()) continue;
    if (w.webContents.id === event.sender.id) continue;
    w.webContents.send("bridge:receive", channel, data);
  }
});

/* ------------------------------------------------------------------ *
 *  Tray — quick timer control from the OS menu bar / system tray
 * ------------------------------------------------------------------ */
function trayIcon() {
  const candidates = [
    path.join(__dirname, "icon.png"),
    path.join(__dirname, "tray.png"),
    path.join(__dirname, "..", "build", "icons", "512x512.png"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const img = nativeImage.createFromPath(p).resize({ width: 22, height: 22 });
      if (!img.isEmpty()) {
        // macOS template images follow the menu bar light/dark theme
        if (process.platform === "darwin") img.setTemplateImage(true);
        return img;
      }
    }
  }
  return nativeImage.createEmpty();
}

/** Tray timer/theme commands always go to the widget (the timer owner). */
function send(cmd) {
  sendTo(widgetWin, "command", cmd);
}

/** Mirrors src/lib/themes.ts — keep in sync when adding fruits. */
const THEME_NAMES = {
  tomato: "Tomato",
  apple: "Apple",
  greenapple: "Green Apple",
  mango: "Mango",
  lemon: "Lemon",
  lime: "Lime",
  orange: "Orange",
  strawberry: "Strawberry",
  blueberry: "Blueberry",
  grapes: "Grapes",
  cherry: "Cherry",
  peach: "Peach",
  pear: "Pear",
  banana: "Banana",
  pineapple: "Pineapple",
  watermelon: "Watermelon",
  kiwi: "Kiwi",
};

function buildThemeSubmenu() {
  return Object.entries(THEME_NAMES).map(([id, name]) => ({
    label: name,
    click: () => send(`theme:${id}`),
  }));
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip(APP_NAME);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Show widget", click: () => widgetWin && widgetWin.show() },
      { type: "separator" },
      { label: "Start / Pause", click: () => send("toggle") },
      { label: "Reset", click: () => send("reset") },
      { label: "Skip phase", click: () => send("skip") },
      { type: "separator" },
      { label: "Theme", submenu: buildThemeSubmenu() },
      {
        label: "Colour scheme",
        submenu: [
          { label: "☀  Light", click: () => send("mode:light") },
          { label: "🌙  Dark", click: () => send("mode:dark") },
          { label: "💻  Auto (follow OS)", click: () => send("mode:system") },
        ],
      },
      { type: "separator" },
      { label: "Settings…", click: () => createSettingsWindow() },
      { label: `Quit ${APP_NAME}`, click: () => ((quitting = true), app.quit()) },
    ]),
  );
  tray.on("click", () =>
    widgetWin ? (widgetWin.isVisible() ? widgetWin.hide() : widgetWin.show()) : null,
  );
}

/* ------------------------------------------------------------------ *
 *  App lifecycle
 * ------------------------------------------------------------------ */
app.whenReady().then(() => {
  app.setName(APP_NAME);
  if (process.platform === "darwin" && app.setAboutPanelOptions) {
    app.setAboutPanelOptions({
      applicationName: APP_NAME,
      applicationVersion: app.getVersion(),
      credits: "A floating fruit-shaped focus timer.",
    });
  }
  createWidgetWindow();
  createTray();

  // macOS: agent app, no Dock icon (lives in the tray instead)
  if (process.platform === "darwin" && app.dock) app.dock.hide();

  // Optional global shortcuts — registered only while the app runs.
  try {
    globalShortcut.register("Alt+Shift+P", () => send("toggle"));
    globalShortcut.register("Alt+Shift+R", () => send("reset"));
  } catch {
    /* shortcuts can collide with other apps */
  }

  app.on("activate", () => {
    if (widgetWin) widgetWin.show();
    else createWidgetWindow();
  });
});

app.on("before-quit", () => {
  quitting = true;
});

app.on("will-quit", () => {
  try {
    globalShortcut.unregisterAll();
  } catch {
    /* noop */
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
