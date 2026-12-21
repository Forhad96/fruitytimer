import { useState } from "react";
import { Check, Copy, FileCode2, FolderTree, Package, Rocket, Keyboard } from "lucide-react";
import { cn } from "@/utils/cn";

const TREE = `fruitytimer/
├─ electron/
│  ├─ main.cjs            # frameless + transparent + always-on-top window, tray, IPC
│  └─ preload.cjs         # contextBridge -> window.fruityTimer
├─ build/
│  └─ icons/512x512.png   # app + tray icon (electron-builder only)
├─ src/
│  ├─ components/
│  │  ├─ FruitSvg.tsx      # 17 fruit vectors + liquid progress fill
│  │  ├─ Widget.tsx        # drag, resize, control dock, right-click menu
│  │  ├─ ThemeTab.tsx      # light/dark/auto + 17-fruit gallery + size slider
│  │  ├─ SettingsPanel.tsx # theme · timer · alarm · stats · about tabs
│  │  ├─ SupportDialog.tsx # buy-me-a-coffee + SupportKori + socials
│  │  ├─ BrandIcons.tsx    # inline GitHub / LinkedIn / Facebook marks
│  │  └─ Docs.tsx
│  ├─ lib/
│  │  ├─ app.ts            # ★ app identity: APP_NAME, appId, storage keys
│  │  ├─ links.ts          # ★ social profiles + donation URLs
│  │  ├─ audio.ts          # WebAudio synth alarms + custom file playback
│  │  ├─ desktop.ts        # typed IPC bridge (no-ops in the browser)
│  │  ├─ storage.ts        # settings + session history persistence
│  │  ├─ themes.ts         # palettes + SVG path geometry
│  │  └─ usePomodoro.ts    # timestamp-accurate countdown state machine
│  ├─ App.tsx
│  ├─ index.css            # design tokens for light + dark mode
│  └─ main.tsx
├─ electron-builder.yml    # Linux / Windows / macOS targets
├─ index.html
├─ package.desktop.json    # merge into package.json for packaging
└─ vite.config.ts`;

const MAIN_CJS = `// electron/main.cjs
/**
 * FruityTimer — Electron main process
 * --------------------------------------
 * Creates a frameless, transparent, always-on-top floating window and exposes
 * a small IPC surface that the React renderer drives through
 * \`window.fruitPomodoro\` (see electron/preload.cjs).
 *
 * Everything here is cross-platform: Linux (X11 + Wayland notes below),
 * Windows and macOS.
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
const APP_TITLE = \`\\u{1F353} \${APP_NAME}\`;
const LEGACY_PRODUCT_NAME = "Fruit Pomodoro";

/* keep in sync with WIDGET_MIN_W / WIDGET_MAX_W in src/lib/storage.ts */
const MIN_W = 88;
const MAX_W = 520;
const BASE_W = 320;
const BASE_H = 470;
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
    if (win) {
      win.show();
      win.focus();
    }
  });
}

let win = null;
let tray = null;
let quitting = false;

/* Linux compositors: these switches make transparent windows actually work. */
if (process.platform === "linux") {
  app.commandLine.appendSwitch("enable-transparent-visuals");
  app.commandLine.appendSwitch("disable-gpu-compositing");
  app.commandLine.appendSwitch("disable-features", "WindowsScrollingPersonality");
}

function readState() {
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

function writeState(patch) {
  try {
    const next = { ...readState(), ...patch };
    fs.writeFileSync(CONFIG_FILE(), JSON.stringify(next, null, 2));
  } catch {
    /* userData may be read-only during early boot */
  }
}

function createWindow() {
  const state = readState();
  const { workArea } = screen.getPrimaryDisplay();
  const width = Math.min(MAX_W, Math.max(MIN_W, state.width || BASE_W));
  const height = state.height || BASE_H;

  win = new BrowserWindow({
    width,
    height,
    x: Number.isFinite(state.x) ? state.x : workArea.x + workArea.width - width - 48,
    y: Number.isFinite(state.y) ? state.y : workArea.y + Math.round(workArea.height * 0.16),
    minWidth: MIN_W,
    minHeight: 200,
    maxWidth: MAX_W,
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
    title: APP_TITLE,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false, // keep the countdown accurate when blurred
      spellcheck: false,
    },
  });

  win.setAlwaysOnTop(state.alwaysOnTop !== false, "screen-saver");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // macOS: agent app, no Dock icon (lives in the tray instead)
  if (process.platform === "darwin") app.dock.hide();

  if (!app.isPackaged) {
    const url = process.env.VITE_DEV_SERVER_URL || "http://localhost:5173";
    win.loadURL(url);
    // win.webContents.openDevTools({ mode: "detach" });
  } else {
    win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  win.once("ready-to-show", () => win && win.show());

  // remember geometry
  const persist = () => {
    if (!win) return;
    const [x, y] = win.getPosition();
    const [w, h] = win.getSize();
    writeState({ x, y, width: w, height: h });
  };
  win.on("moved", persist);
  win.on("resized", persist);

  // closing hides to tray instead of quitting (Windows/Linux convention)
  win.on("close", (e) => {
    if (!quitting) {
      e.preventDefault();
      win && win.hide();
    }
  });

  win.on("closed", () => {
    win = null;
  });
}

/* ------------------------------------------------------------------ *
 *  IPC surface (mirrors the DesktopBridge type in src/lib/desktop.ts)
 * ------------------------------------------------------------------ */
ipcMain.on("win:move", (_e, dx, dy) => {
  if (!win) return;
  const [x, y] = win.getPosition();
  win.setPosition(Math.round(x + Number(dx || 0)), Math.round(y + Number(dy || 0)));
});

ipcMain.on("win:resize", (_e, w, h) => {
  if (!win) return;
  win.setBounds({
    width: Math.round(Math.min(MAX_W, Math.max(MIN_W, Number(w)))),
    height: Math.round(Math.min(1200, Math.max(180, Number(h)))),
  });
});

ipcMain.on("win:always-on-top", (_e, v) => {
  if (!win) return;
  win.setAlwaysOnTop(!!v, "screen-saver");
  writeState({ alwaysOnTop: !!v });
});

ipcMain.on("win:minimize", () => win && win.minimize());
ipcMain.on("win:close", () => win && win.hide());

ipcMain.on("app:quit", () => {
  quitting = true;
  app.quit();
});

ipcMain.on("shell:open-external", (_e, url) => {
  if (typeof url === "string" && /^https?:\\/\\//i.test(url)) shell.openExternal(url);
});

ipcMain.handle("app:notify", (_e, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title: String(title || APP_TITLE), body: String(body || ""), silent: true }).show();
  }
});

/* ------------------------------------------------------------------ *
 *  Tray — quick timer control from the OS menu bar / system tray
 * ------------------------------------------------------------------ */
function trayIcon() {
  const candidates = [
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

function send(cmd) {
  if (win) win.webContents.send("command", cmd);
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
    click: () => send(\`theme:\${id}\`),
  }));
}

function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip(APP_NAME);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Show widget", click: () => win && win.show() },
      { type: "separator" },
      { label: "Start / Pause", click: () => send("toggle") },
      { label: "Reset", click: () => send("reset") },
      { label: "Skip phase", click: () => send("skip") },
      { type: "separator" },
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
      { label: "Settings", click: () => (send("settings"), win && win.show()) },
      { label: \`Quit \${APP_NAME}\`, click: () => ((quitting = true), app.quit()) },
    ]),
  );
  tray.on("click", () => (win ? (win.isVisible() ? win.hide() : win.show()) : null));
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
  createWindow();
  createTray();

  // Optional global shortcuts — registered only while the app runs.
  try {
    globalShortcut.register("Alt+Shift+P", () => send("toggle"));
    globalShortcut.register("Alt+Shift+R", () => send("reset"));
  } catch {
    /* shortcuts can collide with other apps */
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else if (win) win.show();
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
});`;

const PRELOAD_CJS = `// electron/preload.cjs
/**
 * FruityTimer — preload script
 * -------------------------------
 * Bridges the sandboxed renderer to the main process with a narrow,
 * typed surface: \`window.fruityTimer\`. No Node APIs leak into the page.
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("fruityTimer", {
  isDesktop: true,
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    node: process.versions.node,
    chrome: process.versions.chrome,
  },

  // window controls
  minimize: () => ipcRenderer.send("win:minimize"),
  close: () => ipcRenderer.send("win:close"),
  quit: () => ipcRenderer.send("app:quit"),
  setAlwaysOnTop: (v) => ipcRenderer.send("win:always-on-top", v),
  /** Drag the frameless window by a pixel delta (called on pointermove). */
  moveBy: (dx, dy) => ipcRenderer.send("win:move", dx, dy),
  resizeTo: (w, h) => ipcRenderer.send("win:resize", w, h),

  // shell + system
  openExternal: (url) => ipcRenderer.send("shell:open-external", url),
  showNotification: (title, body) => ipcRenderer.send("app:notify", { title, body }),

  // tray / global-shortcut commands pushed from the main process
  onCommand: (cb) => {
    const listener = (_event, cmd) => cb(cmd);
    ipcRenderer.on("command", listener);
    return () => ipcRenderer.removeListener("command", listener);
  },
});`;

const PACKAGE_JSON = `{
  "name": "fruitytimer",
  "productName": "FruityTimer",
  "description": "A floating, resizable, always-on-top fruit-shaped Pomodoro timer for Linux, Windows and macOS.",
  "version": "1.0.0",
  "license": "MIT",
  "author": "FruityTimer contributors",
  "private": true,
  "main": "electron/main.cjs",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "electron:dev": "concurrently -k \\"vite\\" \\"wait-on tcp:5173 && cross-env VITE_DEV_SERVER_URL=http://localhost:5173 electron .\\"",
    "electron:start": "npm run build && electron .",
    "dist:all": "npm run build && electron-builder --config electron-builder.yml -mwl",
    "dist:linux": "npm run build && electron-builder --config electron-builder.yml --linux AppImage deb snap",
    "dist:win": "npm run build && electron-builder --config electron-builder.yml --win nsis portable",
    "dist:mac": "npm run build && electron-builder --config electron-builder.yml --mac dmg zip",
    "dist:dir": "npm run build && electron-builder --config electron-builder.yml --dir"
  },
  "dependencies": {
    "@tailwindcss/vite": "^4.1.17",
    "clsx": "^2.1.1",
    "lucide-react": "^0.470.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "tailwind-merge": "^3.4.0"
  },
  "devDependencies": {
    "@types/node": "^22.19.0",
    "@types/react": "^19.2.0",
    "@types/react-dom": "^19.2.0",
    "@vitejs/plugin-react": "^5.1.0",
    "concurrently": "^9.1.2",
    "cross-env": "^7.0.3",
    "electron": "^33.3.1",
    "electron-builder": "^25.1.8",
    "tailwindcss": "^4.1.17",
    "typescript": "^5.9.0",
    "vite": "^7.3.0",
    "vite-plugin-singlefile": "^2.3.0",
    "wait-on": "^8.0.1"
  },
  "build": {
    "appId": "com.fruitytimer.app"
  }
}`;

const BUILDER_YML = `# electron-builder.yml
# electron-builder configuration for FruityTimer
# One file, three platforms. Run:
#   npm run dist:linux | dist:win | dist:mac | dist:all
appId: com.fruitytimer.app
productName: FruityTimer
copyright: Copyright © 2026 FruityTimer contributors

directories:
  output: release
  buildResources: build

files:
  - dist/**/*
  - electron/**/*
  - package.json

asar: true
compression: maximum
removePackageScripts: true

# ---------------------------------------------------------------- Linux
linux:
  icon: build/icons/
  category: Utility
  synopsis: Floating fruit-shaped Pomodoro timer
  description: >
    A frameless, transparent, always-on-top Pomodoro timer shaped like a
    fruit. 17 themes, custom durations, synthesized alarms or your own audio
    file, light/dark mode, and a tray menu.
  maintainer: you@example.com
  vendor: FruityTimer
  target:
    - target: AppImage
      arch: [x64, arm64]
    - target: deb
      arch: [x64]
    - target: snap
      arch: [x64]
  desktop:
    Name: FruityTimer
    Comment: Floating fruit-shaped focus timer
    StartupWMClass: fruitytimer
    Categories: Utility;Clock;

# ---------------------------------------------------------------- Windows
win:
  icon: build/icons/512x512.png
  artifactName: \${productName}-Setup-\${version}.\${ext}
  requestedExecutionLevel: asInvoker
  target:
    - target: nsis
      arch: [x64]
    - target: portable
      arch: [x64]

nsis:
  oneClick: false
  perMachine: false
  allowElevation: true
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: always
  createStartMenuShortcut: true
  shortcutName: FruityTimer
  uninstallDisplayName: FruityTimer

# ---------------------------------------------------------------- macOS
mac:
  icon: build/icons/512x512.png
  category: public.app-category.productivity
  artifactName: \${productName}-\${version}-\${arch}.\${ext}
  darkModeSupport: true
  extendInfo:
    LSUIElement: true # menu-bar/agent app: no Dock icon
    NSAppleEventsUsageDescription: FruityTimer needs automation permission for focus features.
  target:
    - target: dmg
      arch: [x64, arm64]
    - target: zip
      arch: [x64, arm64]

# Uncomment while developing to skip code signing:
# mac:
#   identity: null
# afterSign: scripts/notarize.js`;

const SHORTCUTS = [
  ["Space", "Start / pause the countdown"],
  ["R", "Reset the current phase"],
  ["Right-click fruit", "Theme switcher + quick timer menu"],
  ["Drag fruit", "Move the frameless window anywhere"],
  ["Drag corner grip", "Smoothly resize the widget"],
  ["Gear icon", "Open the full settings panel"],
  ["Pin icon", "Toggle always-on-top"],
  ["Lock icon", "Lock position (ignores drag + resize)"],
];

type DocTab = "tree" | "main" | "preload" | "package" | "build" | "keys";

export function Docs({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<DocTab>("tree");

  const tabs: { id: DocTab; label: string; icon: React.ReactNode }[] = [
    { id: "tree", label: "Structure", icon: <FolderTree className="h-3.5 w-3.5" /> },
    { id: "main", label: "main.cjs", icon: <FileCode2 className="h-3.5 w-3.5" /> },
    { id: "preload", label: "preload.cjs", icon: <FileCode2 className="h-3.5 w-3.5" /> },
    { id: "package", label: "package.json", icon: <Package className="h-3.5 w-3.5" /> },
    { id: "build", label: "Packaging", icon: <Rocket className="h-3.5 w-3.5" /> },
    { id: "keys", label: "Controls", icon: <Keyboard className="h-3.5 w-3.5" /> },
  ];

  const body: Record<DocTab, React.ReactNode> = {
    tree: (
      <>
        <Callout>
          Everything below ships in this repo. The React renderer you are looking at is byte-for-byte
          the same file Electron loads — <code>desktop.ts</code> swaps real IPC calls for no-ops when
          it does not detect the preload bridge.
        </Callout>
        <CodeBlock lang="text" code={TREE} />
      </>
    ),
    main: (
      <>
        <Callout>
          Frameless + <b>transparent</b> + <b>always on top</b>. The renderer drives movement through{" "}
          <code>win:move</code> deltas so dragging stays 1:1 with the pointer on every OS.
        </Callout>
        <CodeBlock lang="javascript" code={MAIN_CJS} />
      </>
    ),
    preload: (
      <>
        <Callout>
          <code>contextIsolation: true</code> with a narrow <code>contextBridge</code> surface — the
          renderer never touches Node.
        </Callout>
        <CodeBlock lang="javascript" code={PRELOAD_CJS} />
      </>
    ),
    package: (
      <>
        <Callout>
          Copy this over your <code>package.json</code> (or run{" "}
          <code>npm i -D electron electron-builder concurrently cross-env wait-on</code>).
        </Callout>
        <CodeBlock lang="json" code={PACKAGE_JSON} />
      </>
    ),
    build: (
      <>
        <Callout>One config, three platforms — electron-builder picks the right target.</Callout>
        <CodeBlock lang="yaml" code={BUILDER_YML} />
        <CodeBlock
          lang="bash"
         
          code={`# 0) one-time install
npm install
npm i -D electron electron-builder concurrently cross-env wait-on

# 1) develop (hot reload in a transparent frameless window)
npm run electron:dev

# 2) produce installers
npm run dist:linux    # -> release/*.AppImage, *.deb, *.snap
npm run dist:win      # -> release/*.exe (NSIS) + portable exe
npm run dist:mac      # -> release/*.dmg, *.zip  (universal x64 + arm64)

# platform notes
#  Linux : transparent windows need a compositor; the main process adds
#          --enable-transparent-visuals automatically. Snap needs snapcraft.
#  Windows: NSIS gives an installer; 'portable' gives a single .exe.
#  macOS : app.dock.hide() makes it a tray-only agent. Sign with
#          CSC_LINK + CSC_KEY_PASSWORD, then notarise with notarytool.`}
        />
      </>
    ),
    keys: (
      <div className="space-y-1.5">
        {SHORTCUTS.map(([k, v]) => (
          <div
            key={k}
            className="flex items-center justify-between rounded-xl border border-line bg-card px-3 py-2"
          >
            <kbd className="rounded-md border border-line bg-chip px-2 py-0.5 text-[11px] font-medium text-soft">
              {k}
            </kbd>
            <span className="text-[12px] text-dim">{v}</span>
          </div>
        ))}
      </div>
    ),
  };

  return (
    <div className="absolute inset-0 z-50 flex flex-col backdrop-blur-2xl">
      <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <div>
          <h1 className="text-base font-semibold text-fg">Desktop build kit</h1>
          <p className="text-[11px] text-dim">
            Electron + React + Vite + Tailwind · Linux · Windows · macOS
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg px-3 py-1.5 text-xs font-medium text-soft transition hover:bg-cardh hover:text-fg"
        >
          Back to widget
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="flex w-48 shrink-0 flex-col gap-1 border-r border-line p-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12px] font-medium transition",
                tab === t.id
                  ? "bg-cardh text-fg"
                  : "text-dim hover:bg-card hover:text-soft",
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
          <div className="mt-auto rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[10px] leading-relaxed text-emerald-700 dark:text-emerald-200/80">
            <b>Tip:</b> the widget on the right is fully live — drag it, resize it, right-click it.
          </div>
        </nav>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5">{body[tab]}</div>
      </div>
    </div>
  );
}

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-line bg-card px-3.5 py-2.5 text-[12px] leading-relaxed text-soft [&_b]:text-fg [&_code]:rounded [&_code]:bg-chip [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[11px] [&_code]:text-amber-500 dark:[&_code]:text-amber-200/90">
      {children}
    </p>
  );
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="group relative overflow-hidden rounded-xl border border-line bg-card">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">
          {lang}
        </span>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            } catch {
              /* clipboard blocked */
            }
          }}
          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] text-dim transition hover:bg-cardh hover:text-fg"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="max-h-[52vh] overflow-auto p-3.5 text-[11.5px] leading-[1.55] text-soft">
        <code>{code}</code>
      </pre>
    </div>
  );
}
