# 🍓 FruityTimer

A floating, transparent, always-on-top fruit-shaped Pomodoro timer for the desktop.
Built with **Electron 33 + React 19 + Vite 7 + Tailwind CSS 4 + TypeScript**.

The app has two windows that share one timer and one settings store:

| Window | Purpose | Frame |
| --- | --- | --- |
| **Widget** (`?view=widget`) | Always-on-top floating fruit overlay. Owns the timer state. Draggable, resizable, lockable. | Frameless, transparent, skip-taskbar |
| **Settings** (`?view=settings`) | Full settings/theme/stats/about UI. Opens from the widget's ⚙ button or the tray. | Normal OS window (resize, minimize, maximize, fullscreen, snap) |

The same React codebase also runs as a plain browser preview when Electron's preload bridge is not present.

---

## Table of contents

- [Features](#features)
- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Architecture and data flow](#architecture-and-data-flow)
- [Project structure](#project-structure)
- [IPC and bridge contract](#ipc-and-bridge-contract)
- [Widget interactions](#widget-interactions)
- [Timer engine](#timer-engine)
- [Sound and alarms](#sound-and-alarms)
- [Settings, state and persistence](#settings-state-and-persistence)
- [Icons and assets](#icons-and-assets)
- [Building and packaging](#building-and-packaging)
- [Downloads](#downloads)
- [Testing and verification](#testing-and-verification)
- [Versioning](#versioning)
- [Troubleshooting](#troubleshooting)
- [For AI agents](#for-ai-agents)

---

## Features

- **Floating fruit overlay** — transparent frameless window with no shadow, no dock box and no glow behind the fruit (`overflow-hidden` clips everything to the window).
- **Move anywhere** — press and drag the fruit itself; the window follows the real screen cursor across monitors.
- **Resize** — drag the small round grip inside the bottom-right of the fruit, or use the size slider on the Settings → Appearance/Theme tab. Width range: `88–520px`.
- **In-fruit controls** — lock, pin/always-on-top, settings, play/pause, reset, skip, support and themes all live inside the fruit (hidden on tiny sizes). Controls fade in on hover and stay visible while running/finished.
- **Lock position** — stops dragging; the resize grip disappears.
- **17 fruit themes** — each has its own SVG silhouette, palette, stem/seeds/dots and liquid fill. Progress drains the juice inside the fruit.
- **Focus/break timer** — timestamp-driven state machine; accurate even when timers are throttled. Presets + custom minutes, skip, reset, auto-start chains, session history.
- **Web Audio alarms** — Bell, Chime, Digital Beep, Birds, Woodblock (synthesised) or a custom audio file; volume and repeat.
- **Play/Pause UI sounds** — short rising chime on start, falling chime on pause (synthesised in `src/lib/uiSounds.ts`, follows the volume setting).
- **Light/dark/auto modes** — CSS-variable driven; optional fruit-coloured accent tint.
- **Tray + shortcuts** — tray menu for show/hide, start/pause, reset, skip, theme, colour scheme, settings and quit. Global shortcuts: `Alt+Shift+P` (start/pause), `Alt+Shift+R` (reset). In-window: `Space` toggle, `R` reset.
- **State persistence** — settings in `localStorage`; widget geometry and always-on-top in `widget-state.json` in Electron's userData directory.
- **Packaging** — `electron-builder` config for Linux (AppImage, deb), Windows (NSIS), macOS (dmg) and auto GitHub Release publishing.

---

## Quick start

### Requirements

- Node.js 20+ (verified on Node 22)
- Linux (X11/Wayland with compositing), Windows or macOS
- For Electron development: the Electron binary must be installed (see [Troubleshooting](#troubleshooting))

### Install

```bash
pnpm install        # or: npm install
```

> This repo contains both `pnpm-lock.yaml` and `package-lock.json`; `pnpm` is the primary tool.
> `pnpm-workspace.yaml` must keep `allowBuilds: electron: true` (and `esbuild: true`) so Electron's
> postinstall downloads its binary. If you use `npm install`, Electron's install script runs normally.

### Run the desktop app in development (hot reload)

```bash
npm run electron:dev
```

This starts Vite on `http://localhost:5173`, waits for it, then launches Electron with
`VITE_DEV_SERVER_URL=http://localhost:5173`. The main process opens the widget; the settings window
opens on demand.

> Renderer changes hot-reload. Changes to `electron/main.cjs` or `electron/preload.cjs` require
> stopping and restarting `npm run electron:dev`.

### Run only the web preview

```bash
npm run dev          # http://localhost:5173
```

Without the preload bridge, `src/lib/desktop.ts` falls back to no-op browser implementations and
`App.tsx` renders the `BrowserApp` (settings + demo widget/preview). Timer, themes and audio still
work in the browser.

### Run a packaged build without creating installers

```bash
npm run dist:dir
./release/linux-unpacked/react-vite-tailwind
```

`dist:dir` builds the renderer and runs `electron-builder --dir`, updating `release/linux-unpacked`
only (no AppImage/deb/snap). The executable name is the `package.json` `name`, currently
`react-vite-tailwind` (internal name; product name is **FruityTimer**).

---

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Vite dev server (browser preview) on port 5173 |
| `npm run build` | Type-check-free Vite production build into `dist/` (single-file inline build) |
| `npm run preview` | Preview the production renderer build |
| `npm run electron:dev` | Vite + Electron in development (hot reload) |
| `npm run electron:start` | Build renderer, then `electron .` |
| `npm run dist:dir` | Build + unpacked app in `release/linux-unpacked` (fastest way to test Electron changes) |
| `npm run dist:linux` | Build + Linux AppImage/deb |
| `npm run dist:win` | Build + Windows NSIS installer |
| `npm run dist:mac` | Build + macOS dmg (x64 + arm64) |
| `npm run dist:all` | Build for all platforms |
| `npm run version:patch` | Bump patch version in `package.json` (no git tag) |
| `npm run version:minor` | Bump minor version |
| `npm run version:major` | Bump major version |

Type checking is separate:

```bash
npx tsc --noEmit
node --check electron/main.cjs
node --check electron/preload.cjs
```

---

## Architecture and data flow

```
┌──────────────────────────── Electron main (electron/main.cjs) ────────────────────────────┐
│  single-instance lock · tray · global shortcuts · window lifecycle · widget-state.json     │
│                                                                                            │
│  widgetWin  (frameless, transparent, always-on-top)          settingsWin (normal frame)    │
│     loads ?view=widget                                          loads ?view=settings       │
└───────────────▲──────────────────────────────┬───────────────────────────▲─────────────────┘
                │ win:drag-*, win:resize        │ bridge:send relay           │ ui:open-settings
                │ window state persistence      ▼                             │ settings:close
┌───────────────┴──────────────────┐   ┌─────────────────────────────────────┴─────────────────┐
│ WidgetApp  (src/App.tsx)         │   │ SettingsApp (src/App.tsx)                             │
│  usePomodoro(settings)  ← OWNER  │   │  useRemoteTimer() → snapshot + timer-action            │
│  useSyncedSettings()             │   │  useSyncedSettings()                                   │
│  <Widget floating />             │   │  <SettingsPanel /> + <Docs /> + <SupportDialog />      │
│  timer-state broadcast (250ms)   │   │  framed window, responsive layout                      │
└──────────────▲───────────────────┘   └────────────────────────────────────────────────────────┘
               │ pointer events (screenX/Y) → preload → main IPC
               ▼
        electron/preload.cjs  →  window.fruityTimer (typed by src/lib/desktop.ts)
```

### Startup flow

1. `app.requestSingleInstanceLock()` — a second launch reveals the existing widget.
2. `app.whenReady()` sets app name, optionally hides the macOS Dock icon, then:
   - `createWidgetWindow()` reads `widget-state.json`, restores `x/y/width/height/alwaysOnTop`, and loads `/?view=widget`.
   - `createTray()` builds the tray menu from `electron/icon.png` (fallback `build/icons/512x512.png`).
   - Registers global shortcuts (`Alt+Shift+P`, `Alt+Shift+R`).
3. `createSettingsWindow()` is lazy: first triggered by `ui:open-settings` (widget settings button), `ui:open-support`, or the tray “Settings…”.

### View routing

`src/App.tsx` reads `?view=widget|settings`:

- `desktop.isDesktop && view === "widget"` → `WidgetApp`
- `desktop.isDesktop && view === "settings"` → `SettingsApp`
- otherwise → `BrowserApp`

`src/main.tsx` mirrors the view on `<html data-view="...">`. When `data-view="widget"`,
`src/index.css` forces transparent backgrounds for `html`/`body`; the widget window itself uses
`transparent: true`, `frame: false`, `hasShadow: false`, `backgroundColor: "#00000000"`.

### Timer ownership and sync

- **WidgetApp owns the timer**: it calls `usePomodoro(settings)` and is the only place that directly
  mutates timer state from the widget UI.
- Every 250 ms and on `timer-request`, WidgetApp pushes a serialisable snapshot with
  `desktop.send("timer-state", snapshot)`.
- SettingsApp calls `useRemoteTimer()`: it mirrors the latest snapshot into the `PomodoroApi` shape
  and forwards actions (`toggle`, `start`, `pause`, `reset`, `skip`, `setMode`, `setMinutes`,
  `clearHistory`) as `desktop.send("timer-action", action)`.
- WidgetApp listens for `timer-action` and applies those actions to the real timer.
- Tray/global-shortcut commands arrive via `window.fruityTimer.onCommand(cb)` as strings
  (`toggle`, `reset`, `skip`, `theme:<id>`, `mode:<light|dark|system>`, `support`, …). WidgetApp
  handles them.

### Settings sync

- `useSyncedSettings()` loads settings from `localStorage`, and on update persists locally, updates
  React state, and broadcasts `desktop.send("settings", next)` to the other window.
- The other window receives it on channel `"settings"`, saves to its own `localStorage`, and updates
  React state. Re-broadcasts are avoided (only local user edits call `update`).

### Window movement/resize flow

- `Widget.tsx` pointer handlers call `desktop.dragStart(e.screenX, e.screenY)`,
  `desktop.dragMove(e.screenX, e.screenY)`, `desktop.dragEnd()`.
- Main (`win:drag-start`) records `dragOffset = cursor - window position`; `win:drag-move` calls
  `widgetWin.setPosition(cursor - offset)`. Coordinates are screen coordinates, so drag works across
  monitors and is not clamped.
- Resize uses pointer `screenX` in the renderer (`sizeRef`) to compute the new width
  (`startW + (dx * gain)`, gain `0.7` below 160px else `1.4`, clamped to `88–520`). `useEffect`
  pushes `desktop.resizeTo(width, winHeight)`; main calls `setBounds` anchored top-left.
- `widgetWin.on("moved"/"resized")` persists `x/y/width/height` to `widget-state.json`.
- `win:drag-start/move` handlers verify `e.sender === widgetWin.webContents`.

---

## Project structure

```
fruitytimer/
├─ electron/
│  ├─ main.cjs               # windows, IPC, tray, shortcuts, state file, single-instance
│  ├─ preload.cjs            # contextBridge → window.fruityTimer (typed API + event relay)
│  └─ icon.png               # runtime window/tray icon (transparent, tightly cropped tomato)
├─ build/
│  ├─ icon.png               # build-time icon copy
│  └─ icons/<size>x<size>.png# 16…512 icons for electron-builder / tray
├─ public/
│  ├─ icon.png               # favicon for browser/dev (copied to dist)
│  └─ wallpaper.jpg          # browser preview wallpaper
├─ src/
│  ├─ components/
│  │  ├─ Widget.tsx          # floating fruit, in-fruit controls, drag/resize, context menu
│  │  ├─ FruitSvg.tsx        # SVG fruit + liquid fill (groundShadow optional)
│  │  ├─ SettingsPanel.tsx   # responsive settings shell + Theme/Timer/Alarm/Stats/About tabs
│  │  ├─ ThemeTab.tsx        # mode switch + 17-fruit gallery
│  │  ├─ SupportDialog.tsx   # support links modal
│  │  ├─ Docs.tsx            # in-app reference/code viewer
│  │  └─ BrandIcons.tsx      # brand/social SVGs
│  ├─ lib/
│  │  ├─ app.ts              # APP_NAME, storage keys, legacy key migration
│  │  ├─ audio.ts            # AlarmEngine: WebAudio alarms + custom file
│  │  ├─ uiSounds.ts         # start/pause UI chimes
│  │  ├─ desktop.ts          # typed DesktopBridge + browser no-op fallback
│  │  ├─ themes.ts           # 17 fruit palettes + SVG geometry
│  │  ├─ storage.ts          # Settings, defaults, session history, localStorage
│  │  ├─ usePomodoro.ts      # timestamp-driven countdown state machine
│  │  └─ links.ts            # support/social links
│  ├─ App.tsx                # view router, WidgetApp, SettingsApp, BrowserApp, hooks
│  ├─ main.tsx               # React root, sets data-view
│  ├─ index.css              # Tailwind 4 + design tokens + transparent widget rules
│  └─ vite-env.d.ts          # asset + __APP_VERSION__ declarations
├─ electron-builder.yml      # packaging targets + artifact names
├─ package.json              # main, scripts, version (single source of truth)
├─ package.desktop.json      # metadata snapshot used for desktop packaging reference
├─ vite.config.ts            # React/Tailwind/singlefile plugins, @ alias, __APP_VERSION__
├─ pnpm-workspace.yaml       # allowBuilds for electron/esbuild
├─ AGENTS.md                 # rules for AI agents working on this repo
└─ CHANGELOG.md              # version history
```

---

## IPC and bridge contract

All renderer access goes through `window.fruityTimer` exposed by `electron/preload.cjs`, typed by
`DesktopBridge` in `src/lib/desktop.ts`. **When adding IPC, update all three files:**
`electron/main.cjs`, `electron/preload.cjs`, `src/lib/desktop.ts`.

### Preload API (`window.fruityTimer`)

| Method | Direction | Main channel | Purpose |
| --- | --- | --- | --- |
| `version` (property) | sync → renderer | `app:version` (`sendSync`) | App version from `app.getVersion()` (package.json) |
| `platform`, `versions`, `isDesktop` | properties | — | Runtime info |
| `minimize()` | renderer → main | `win:minimize` | Minimize widget |
| `close()` | renderer → main | `win:close` | Hide widget (stays in tray) |
| `quit()` | renderer → main | `app:quit` | Quit app |
| `setAlwaysOnTop(v)` | renderer → main | `win:always-on-top` | Toggle always-on-top and persist |
| `moveBy(dx, dy)` | renderer → main | `win:move` | Legacy delta move |
| `dragStart(x, y)`, `dragMove(x, y)`, `dragEnd()` | renderer → main | `win:drag-start`, `win:drag-move`, `win:drag-end` | Pointer-driven window drag |
| `resizeTo(w, h)` | renderer → main | `win:resize` | Set widget bounds (top-left anchored) |
| `openSettings()` | renderer → main | `ui:open-settings` | Open/focus settings window |
| `closeSettings()` | renderer → main | `settings:close` | Hide settings window |
| `openSupport()` | renderer → main | `ui:open-support` | Open settings window and send `support` command |
| `openExternal(url)` | renderer → main | `shell:open-external` | Open http(s) URL in default browser |
| `showNotification(title, body)` | renderer → main | `app:notify` (`ipcMain.handle`) | Native notification |
| `send(channel, data)` | renderer → main → other window | `bridge:send` → `bridge:receive` | Relay between widget/settings |
| `on(channel, cb)` | other window → renderer | `bridge:receive` | Subscribe to relayed channel; returns unsubscribe |
| `onCommand(cb)` | main → renderer | `command` | Tray/global-shortcut commands (widget only) |

### Bridge channels (relayed between windows only)

| Channel | Payload | Sender → receiver |
| --- | --- | --- |
| `settings` | full `Settings` object | both ways |
| `timer-state` | timer snapshot | Widget → Settings |
| `timer-request` | `true` | Settings → Widget (asks for snapshot) |
| `timer-action` | `TimerAction` (`toggle/start/pause/reset/skip/setMode/setMinutes/clearHistory`) | Settings → Widget |

The `bridge:send` relay skips the sender window and sends to the other window if it exists.
`sendTo(win, ...)` is used by main for commands.

### Main commands sent to widget

`toggle`, `reset`, `skip`, `theme:<fruitId>`, `mode:<light|dark|system>`, `support`
(`support` is also sent to settings when `ui:open-support` opens it).

---

## Widget interactions

- The widget window contains only the fruit; no dock box, glow or shadow. Outer container and fruit
  wrapper both use `overflow-hidden`.
- `FruitSvg` is rendered with `groundShadow={false}` in the widget.
- Controls are percentage-positioned inside the fruit:
  - top row (`top: 28%`): lock (left), pin + settings (right)
  - readout / phase pill: `top: 52%` (readout ignores pointer events; click passes through to drag)
  - play/pause: `top: 71%`
  - secondary row (`top: 83%`, hidden when `compact` = width < 150): reset, skip, support, themes
  - resize grip: bottom-right inside the fruit (`right: 20%`, `bottom: 14%`), always subtly visible
    unless locked
- **Dragging:** pointer down anywhere that is not inside `[data-no-drag]` starts a drag. Only
  individual interactive buttons (and the grip) carry `data-no-drag`. **Never put `data-no-drag` on
  the full overlay container** — that blocks dragging across the whole fruit.
- **Lock:** toggles `locked`; disables drag and hides the resize grip.
- **Context menu:** right-click opens `ContextMenu` (theme/fruit/mode/timer/settings/support).
- **Resizing:** grip calls `onResizeStart/Move/End`; renderer updates `settings.widgetWidth` and
  main resizes the native window; height is derived as `fruitBox + 6` where
  `fruitBox = width * 1.22`.
- **Compact/micro:** `compact` (< 150px) hides secondary row/phase pill; `micro` further simplifies
  readout. Window minimum width is 88px.

---

## Timer engine

`src/lib/usePomodoro.ts`:

- State: `mode` (`focus|break`), `phase` (`idle|running|paused|finished`), `durationMs`,
  `remainingMs`, `history`.
- Countdown is based on `endsAtRef = Date.now() + remaining`; a `requestAnimationFrame` loop updates
  remaining time. It never accumulates interval drift and keeps working if throttled.
- `complete()` sets phase `finished`, logs focus sessions to history, plays the alarm, shows a
  notification (if enabled), updates the document title, and optionally chains to the next phase
  (`autoStartBreaks` / `autoStartFocus`).
- `start()` and `pause()` fire `uiSounds.start(volume)` / `uiSounds.pause(volume)`.
- `reset()`, `skip()`, `setMode()`, `setMinutes()` stop any alarm; `reset` returns to idle and
  resets remaining to the current duration.
- Keyboard: `Space` toggles unless typing in an input/textarea/select; `R` resets.
- Display rounds up minutes when seconds are hidden; appends seconds when `showSeconds` is on or
  while idle.

---

## Sound and alarms

### AlarmEngine (`src/lib/audio.ts`)

- Web Audio synthesised patterns: `bell`, `chime`, `digital`, `birds`, `woodblock`.
- `custom`: plays a data/object URL stored in settings; falls back to `chime` if unavailable.
- `volume` (0–1), `repeat` (1–5), `stop()` cancels scheduled nodes/timers.
- `preview(id, volume)` for the settings UI.
- Played on phase completion by `usePomodoro.complete()`.

### UI cues (`src/lib/uiSounds.ts`)

- `uiSounds.start(volume)`: rising two-note chime.
- `uiSounds.pause(volume)`: falling two-note tone.
- Uses its own `AudioContext`, resumed before playing. Electron main adds
  `autoplay-policy=no-user-gesture-required` so cues also play when triggered by tray/global
  shortcut.

---

## Settings, state and persistence

### Renderer

- `localStorage` keys (see `src/lib/app.ts`): namespaced with `APP_SLUG` and `STORAGE_VERSION`
  (`SETTINGS_KEY`, `HISTORY_KEY`). Legacy pre-rename keys are migrated.
- `Settings` schema lives in `src/lib/storage.ts`; adding a field means adding it to `Settings`,
  `DEFAULT_SETTINGS`, and the UI control. Unknown fruit ids are dropped on load.
- Settings include: `fruit`, `widgetWidth`, `mode`, `tintUi`, `focusMinutes`, `breakMinutes`,
  `autoStartBreaks`, `autoStartFocus`, `sound`, `volume`, `alarmRepeat`, `notifications`,
  `alwaysOnTop`, `showSeconds`, `opacity`, `scale`, `task`.
- History: last 60 sessions (`SessionRecord`).

### Main process

- `widget-state.json` in `app.getPath("userData")` (Linux: `~/.config/react-vite-tailwind/`, since
  `package.json` name is `react-vite-tailwind`). Persists `x`, `y`, `width`, `height`,
  `alwaysOnTop`, and `settingsBounds`. Falls back to legacy `Fruit Pomodoro` file.
- Settings window bounds are saved on move/resize unless minimized/maximized/fullscreen.
- Theme accent/mode is applied by `useTheme` via CSS variables (`--accent`, `--accent-fg`, tokens in
  `index.css`) and `data-mode` on `<html>`.

---

## Icons and assets

- `build/icons/<size>x<size>.png` (`16,24,32,48,64,128,256,512`) — transparent-background,
  tightly-cropped tomato used by electron-builder and desktop integration.
- `electron/icon.png` — runtime tray & window icon (`BrowserWindow({ icon })`, tray fallback).
  Because it lives in `electron/`, it is included in the packaged `app.asar`.
- `public/icon.png` — favicon for the web preview / built dist; linked from `index.html`.
- To replace the icon, generate a square transparent PNG with ~4–7% padding and overwrite all sizes
  above (and `build/icon.png`). Avoid checkerboard/fake-transparency backgrounds — they show up in
  the tray and window decorations.
- Widget UI transparency rules live in `src/index.css` under `html[data-view="widget"]`.

---

## Building and packaging

`electron-builder.yml` packages `dist/**/*`, `electron/**/*`, `package.json` into `app.asar`.

```bash
npm run dist:dir            # unpacked app (release/linux-unpacked) — quick verification
npm run dist:linux          # AppImage + deb
npm run dist:win            # NSIS installer
npm run dist:mac            # dmg (x64 + arm64)
```

Installer filenames use `${productName}-${version}-${os}-${arch}.${ext}` so users can tell platforms apart (e.g. `FruityTimer-1.1.0-windows-x64.exe`, `FruityTimer-1.1.0-mac-arm64.dmg`, `FruityTimer-1.1.0-linux-x64.AppImage`).

- The unpacked binary is `release/linux-unpacked/react-vite-tailwind` (name from package.json).
- `npm run electron:start` builds the renderer and runs `electron .` against `dist/`.
- Build output goes to `release/`; `dist/` is the Vite single-file bundle.

---

## Downloads

Installers for every release are attached to the GitHub Releases page:

**[Download the latest FruityTimer release](https://github.com/Forhad96/fruitytimer/releases/latest)**

| Platform | Architecture | File |
|---|---|---|
| Windows | x64 | `FruityTimer-<version>-windows-x64.exe` |
| macOS | Apple Silicon (M-series) | `FruityTimer-<version>-mac-arm64.dmg` |
| macOS | Intel | `FruityTimer-<version>-mac-x64.dmg` |
| Linux | x86-64 (AppImage) | `FruityTimer-<version>-linux-x64.AppImage` |
| Linux | x86-64 (Debian/Ubuntu) | `FruityTimer-<version>-linux-x64.deb` |

> **Unsigned builds:** the installers are not code-signed. On first launch, Windows SmartScreen and
> macOS Gatekeeper will warn you. On Windows click **More info → Run anyway**. On macOS right-click
> the app → **Open** (or allow it under System Settings → Privacy & Security).

---

## Testing and verification

There is no automated test suite currently. Minimum verification after any change:

```bash
npx tsc --noEmit
node --check electron/main.cjs
node --check electron/preload.cjs
npm run build
npm run dist:dir
```

Manual smoke tests (especially for window/IPC changes):

1. Run `npm run electron:dev` (restart after main/preload changes) or
   `./release/linux-unpacked/react-vite-tailwind`.
2. Drag the fruit by its body across the screen → window moves; position persists after restart.
3. Hover the fruit → in-fruit controls appear; click Play → countdown runs + rising sound; click
   again → pauses + falling sound.
4. Drag the resize grip → fruit resizes smoothly; settings persists width.
5. Click ⚙ → Settings window opens with normal frame; resize/minimize/maximize it; settings changes
   in either window sync to the other.
6. Right-click fruit → context menu opens; theme changes update fruit/palette.
7. Lock → drag disabled, grip hidden; Unlock restores.
8. Tray icon visible with transparent background; tray menu commands control the widget.
9. Completion → alarm, notification, history entry (if focus), optional auto-start next phase.

On X11 you can verify window movement/resizing with `xdotool` (`getwindowgeometry`, `mousemove`,
`mousedown/mouseup`). Avoid `pkill -f` on command strings matching your own shell command.

---

## Versioning

- **Single source of truth:** `version` in `package.json`.
- The UI reads it dynamically:
  - Electron: `app:version` IPC (`app.getVersion()`), exposed as `window.fruityTimer.version` →
    `desktop.version`; shown in Settings → About.
  - Browser preview: Vite `define.__APP_VERSION__` from `package.json`.
- Do not hardcode the version in components. (`src/components/Docs.tsx` contains illustrative static
  snippets; actual runtime files are authoritative.)
- Use **Semantic Versioning** `MAJOR.MINOR.PATCH`:
  - **PATCH** — bug fixes, copy/icon tweaks, styling/polish, docs.
  - **MINOR** — new user-facing features or settings, backward-compatible IPC additions.
  - **MAJOR** — breaking changes to storage/IPC/packaging or UX removals.
- Every behaviour-affecting change must bump the version and add an entry to `CHANGELOG.md`.
  Convenience scripts:

  ```bash
  npm run version:patch   # npm version patch --no-git-tag-version
  npm run version:minor
  npm run version:major
  ```

- After bumping, rebuild (`npm run dist:dir` at minimum) and confirm About shows the new version.
- `package.desktop.json` is a metadata snapshot; keep its `version` in sync when making a release.

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Electron failed to install correctly` | `pnpm-workspace.yaml` must have `allowBuilds: electron: true`; run `node node_modules/.pnpm/electron@<version>.../node_modules/electron/install.js` or reinstall Electron. |
| Widget has a dark/red box or shadow | Ensure `overflow-hidden` on widget containers, `groundShadow={false}`, no ambient glow div, and `html[data-view="widget"]` transparency CSS is present. |
| Dragging doesn't work | A full-size element (e.g. controls overlay) likely has `data-no-drag`; only individual buttons should have it. Check `e.target.closest("[data-no-drag]")`. |
| Resize grip invisible | Grip only hides when `locked`; otherwise it should be visible (subtly) at bottom-right inside the fruit. |
| Settings window missing frame/minimize | `createSettingsWindow` must keep `frame: true`, `resizable/minimizable/maximizable/fullscreenable: true`. |
| Tray icon blank in packaged app | Tray loads `electron/icon.png`; ensure the file exists and `electron/**/*` is in `electron-builder.yml` `files`. |
| `electron:dev` hang / no window | Restart dev process; check port 5173 is free and `VITE_DEV_SERVER_URL` points to the running Vite server. |
| GPU/NSS errors on Linux console | Harmless Chromium environment noise (`viz_main_impl`, `nss_util`) — app still runs. |
| Settings/state not persisting | Check `localStorage` in the renderer and `widget-state.json` under `~/.config/<package name>/` (currently `react-vite-tailwind`). |

---

## For AI agents

Read `AGENTS.md` before changing anything. It contains the repository rules, the full data/control
flow summary, the required verification commands, and the mandatory versioning workflow.
