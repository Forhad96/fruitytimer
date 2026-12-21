# AGENTS.md — FruityTimer

This file is the operating manual for AI coding agents working in this repository.
Read it fully (and skim `README.md`) before making any change.

## 1. Project at a glance

- **FruityTimer** is an Electron 33 + React 19 + Vite 7 + Tailwind CSS 4 + TypeScript desktop
  Pomodoro timer shaped like a fruit.
- Internal npm package name: `react-vite-tailwind` (packaged executable on Linux:
  `release/linux-unpacked/react-vite-tailwind`). Product name: **FruityTimer**.
- Two Electron windows share one timer and one settings store:
  - **Widget** (`?view=widget`): frameless, transparent, always-on-top, skip-taskbar overlay.
    **Owns the timer** (`usePomodoro`) and broadcasts snapshots.
  - **Settings** (`?view=settings`): normal framed, resizable/minimizable/maximizable/fullscreen
    window; uses `useRemoteTimer()` to mirror the widget timer over IPC.
- Browser preview (`npm run dev`) has no preload bridge: `src/lib/desktop.ts` returns no-op
  implementations and `App.tsx` renders `BrowserApp`.

## 2. Non-negotiable rules

1. **Always bump the app version on every code change** (see §3). Never leave `package.json`
   version stale after behaviour/UI/icon/IPC changes.
2. **Keep documentation in sync**: update `README.md`, this `AGENTS.md` (if flow/IPC changes) and
   `CHANGELOG.md` whenever you change architecture, scripts, IPC, or user-facing behaviour.
3. **Do not hardcode the version** in UI. The single source of truth is `package.json` `version`;
   runtime reads it through `window.fruityTimer.version` (Electron `app:version`) and
   `__APP_VERSION__` (Vite define from `package.json`). Settings → About uses `desktop.version`.
4. **When adding/changing an IPC call, update all three layers together:**
   - `electron/main.cjs` (`ipcMain.on/handle`)
   - `electron/preload.cjs` (expose on `window.fruityTimer`)
   - `src/lib/desktop.ts` (`DesktopBridge` interface + `browserBridge` no-op)
5. **Bridge channels** (`settings`, `timer-state`, `timer-request`, `timer-action`) are relayed by
   main's `bridge:send` → `bridge:receive`. Only the widget window owns the real timer.
6. **Data-no-drag rule:** `Widget.tsx` starts dragging unless `e.target.closest("[data-no-drag]")`.
   Put `data-no-drag` only on individual interactive elements (buttons, grip). **Never on a
   full-size overlay/container** — it blocks dragging across the entire fruit.
7. **Widget must stay transparent, shadow-free and clipped:** no ambient glow div, no
   `drop-shadow-*` on the widget `FruitSvg`, pass `groundShadow={false}`, keep `overflow-hidden` on
   the fixed root and fruit wrapper, keep `transparent: true`, `frame: false`, `hasShadow: false`,
   `backgroundColor: "#00000000"` in main. `html[data-view="widget"]` CSS keeps page transparent.
8. **Do not break browser preview**: guard Electron-only APIs behind `desktop.isDesktop`/no-ops.
9. **Do not commit, tag, or push** unless the user explicitly asks.
10. Verify before finishing (§6). Report honestly what was and wasn't tested.

## 3. Versioning workflow (mandatory)

Semantic Versioning `MAJOR.MINOR.PATCH` in `package.json`:

- **PATCH**: bug fixes, styling/polish, icon/asset swaps, docs-only, small copy changes.
- **MINOR**: new user-facing features/settings, backward-compatible IPC/channel additions.
- **MAJOR**: breaking IPC/storage changes, removed features, incompatible UX overhauls.

On every change:

1. Bump `package.json` `version` with one of:
   ```bash
   npm run version:patch   # npm version patch --no-git-tag-version
   npm run version:minor
   npm run version:major
   ```
   (or edit `package.json` directly if you also need to keep `package.desktop.json` in sync).
2. Keep `package.desktop.json` `version` in sync for releases.
3. Add/update the matching entry at the top of `CHANGELOG.md` (Keep a Changelog style:
   `### Added`, `### Changed`, `### Fixed`, `### Removed`).
4. Do **not** hardcode the new version anywhere in `src/` or `electron/`. Settings → About and
   browser preview update automatically from `package.json`.
5. Rebuild and verify the displayed version:
   - `npm run build`
   - `npm run dist:dir` (rebuilds `release/linux-unpacked`; version is baked into packaged
     `package.json`/About)
   - In dev, restart `npm run electron:dev` (main/preload changes don't hot-reload).

## 4. Full runtime flow (how the app works)

### Launcher / main process (`electron/main.cjs`)

1. `requestSingleInstanceLock()`; second launch shows the existing widget.
2. `app.whenReady()`:
   - `app.setName("FruityTimer")`; optional macOS about/dock hiding.
   - `createWidgetWindow()` reads `widget-state.json` from `app.getPath("userData")` and loads
     `${VITE_DEV_SERVER_URL}/?view=widget` in dev or `dist/index.html?view=widget` in production.
     Restores `x/y`, `width` (clamped 88–520), `height` (120–1400), `alwaysOnTop` (default true).
   - `createTray()` uses `electron/icon.png` (fallback `build/icons/512x512.png`), builds menu:
     Show widget, Start/Pause (`toggle`), Reset (`reset`), Skip (`skip`), Theme submenu
     (`theme:<id>`), Colour scheme (`mode:<light|dark|system>`), Settings…, Quit.
   - Registers global shortcuts `Alt+Shift+P` → `toggle`, `Alt+Shift+R` → `reset`.
3. `createSettingsWindow()` is lazy: triggered by IPC `ui:open-settings`, `ui:open-support`, or tray
   Settings. Normal framed window (min 460×440, defaults 1000×760, bounds persisted as
   `settingsBounds`).
4. `loadView(win, view)` in dev uses `VITE_DEV_SERVER_URL` + `/?view=<view>`; in production loads
   `dist/index.html` with query `?view=<view>`.
5. `app.commandLine` on Linux: `enable-transparent-visuals`, `disable-gpu-compositing`,
   `disable-features=WindowsScrollingPersonality`; globally `autoplay-policy=no-user-gesture-required`.

### IPC summary (`electron/main.cjs` ↔ `electron/preload.cjs` ↔ `src/lib/desktop.ts`)

- **Version:** `app:version` (`ipcMain.on` + `sendSync`) → `window.fruityTimer.version`.
- **Widget window control:** `win:minimize`, `win:close` (hide to tray), `app:quit`,
  `win:always-on-top`, `win:move` (legacy delta), `win:drag-start`/`win:drag-move`/`win:drag-end`
  (screen coords, main stores offset and calls `setPosition`), `win:resize` (main `setBounds`
  top-left anchored; height derived in renderer as `fruitBox + 6` where `fruitBox = width * 1.22`).
  Drag/resize IPC validates `e.sender === widgetWin.webContents` for drag.
- **Windows/system:** `ui:open-settings`, `settings:close`, `ui:open-support` (opens settings and
  sends `support` command), `shell:open-external` (http/https only), `app:notify`.
- **Bridge relay:** `bridge:send` forwards to the *other* window as `bridge:receive`. Channels:
  - `settings` (full settings object, both directions)
  - `timer-state` (widget → settings snapshot every 250 ms and on request)
  - `timer-request` (settings → widget asks for snapshot)
  - `timer-action` (settings → widget action object: `toggle|start|pause|reset|skip|setMode|setMinutes|clearHistory`)
- **Main → widget commands** via `win.webContents.send("command", cmd)` consumed by
  `desktop.onCommand`: `toggle`, `reset`, `skip`, `theme:<id>`, `mode:<mode>`, `support`.

### Renderer routing (`src/App.tsx`, `src/main.tsx`)

- `currentView()` reads `?view=widget|settings`.
- `App`: desktop + widget → `WidgetApp`; desktop + settings → `SettingsApp`; else `BrowserApp`.
- `main.tsx` sets `document.documentElement.dataset.view` and `src/index.css` uses it (widget page is
  transparent).
- `useSyncedSettings()`: localStorage load + update persists, broadcasts `"settings"` to other window;
  listens for incoming `"settings"` and saves/updates.
- `useTheme()`: sets `data-mode`/`color-scheme` and CSS vars `--accent`, `--accent-fg`,
  `--panel-solid`.
- `WidgetApp` owns `usePomodoro(settings)`, broadcasts `timer-state` every 250 ms, answers
  `timer-request`, applies `timer-action`, handles `onCommand`.
- `SettingsApp` owns no timer: `useRemoteTimer()` mirrors snapshots into `PomodoroApi`, sends actions
  via `timer-action`, requests snapshot on mount. Renders responsive `SettingsPanel` + `Docs` +
  `SupportDialog`.

### Widget rendering (`src/components/Widget.tsx`)

- Root: `fixed select-none overflow-hidden`; width = `settings.widgetWidth`, height content =
  `fruitBox = width * 1.22`, opacity = `settings.opacity`, cursor grab/default based on lock.
  Pointer handlers: drag start/move/end, context menu, hover state.
- Fruit wrapper: `relative overflow-hidden` height `fruitBox`; `<FruitSvg groundShadow={false} />`.
- In-fruit controls overlay (`absolute inset-0`, **no `data-no-drag` on container**) fades in when
  `hover || running || finished`; when hidden it is `pointer-events-none opacity-0`.
  - top row `top: 28%`, `left: 19%`, `right: 15%`: lock (left), pin + settings (right)
  - readout `top: 52%` (`pointer-events-none`)
  - play/pause `top: 71%` (pill button, `data-no-drag`)
  - secondary row `top: 83%` (hidden when `compact`, i.e. width < 150): reset, skip, support, themes
  - resize grip inside fruit `right: 20%`, `bottom: 14%` (24px, subtle visible, hidden only when
    locked; `onPointerDown` sets pointer capture and stops propagation)
- `FruitBtn` and all buttons carry `data-no-drag`.
- Right-click opens `ContextMenu` (fruit/mode/timer/settings/support), rendered outside the clipped
  root as a sibling so `overflow-hidden` does not clip it.
- Window height must remain `Math.round(fruitBox + 6)` so no invisible strip blocks desktop clicks.

### Timer (`src/lib/usePomodoro.ts`)

- Timestamp-driven (`endsAtRef = Date.now() + remaining`), rAF loop; no accumulated drift.
- States `mode` (`focus|break`), `phase` (`idle|running|paused|finished`), `durationMs`,
  `remainingMs`, history (last 60).
- `start()` / `pause()` call `uiSounds.start/pause(settings.volume)`.
- `complete()`: sets finished, logs focus session, plays `alarm.play(settings.sound, volume)`, shows
  notification if enabled, updates title, optionally chains to next phase after 2.2 s.
- `reset/skip/setMode/setMinutes` stop the alarm; `Space` toggles and `R` resets (unless typing in an
  input/select/textarea).
- Settings fields (defaults in `src/lib/storage.ts`): `fruit`, `widgetWidth`, `mode`, `tintUi`,
  `focusMinutes`, `breakMinutes`, `autoStartBreaks`, `autoStartFocus`, `sound`, `volume`,
  `alarmRepeat`, `notifications`, `alwaysOnTop`, `showSeconds`, `opacity`, `scale`, `task`.
  Persisted in `localStorage` with namespaced keys from `src/lib/app.ts` (legacy migration exists).

### Audio (`src/lib/audio.ts`, `src/lib/uiSounds.ts`)

- `alarm` (AlarmEngine): WebAudio synthesised patterns (`bell`, `chime`, `digital`, `birds`,
  `woodblock`) + custom audio URL fallback; `volume`, `repeat`, `stop()`, `preview()`.
- `uiSounds`: short rising start chime / falling pause chime, follows `settings.volume`.

### Assets/icons

- Transparent, tightly-cropped tomato icon in:
  - `build/icons/{16,24,32,48,64,128,256,512}x{...}.png`, `build/icon.png` (builder)
  - `electron/icon.png` (runtime `BrowserWindow({icon})` + tray; included in `app.asar`)
  - `public/icon.png` (favicon; copied to `dist`)
- `index.html` links `/icon.png`.
- Never use checkerboard backgrounds or dark tiles for icons; crop content with small padding.

## 5. Common change recipes

- **New IPC method:** update `electron/main.cjs`, `electron/preload.cjs`, `src/lib/desktop.ts`
  (interface + browser no-op), call site, `README.md` IPC table, `AGENTS.md`, bump version, changelog,
  verify.
- **New bridge channel:** add sender/receiver in `src/App.tsx`, document in both docs, bump MINOR if
  user-facing.
- **New setting:** `src/lib/storage.ts` (`Settings` + `DEFAULT_SETTINGS`), settings UI, persistence
  is automatic; bump MINOR.
- **New theme/fruit:** `src/lib/themes.ts` (`FRUITS`), keep `THEME_NAMES` in `electron/main.cjs` in
  sync for tray submenu; bump MINOR.
- **New sound:** extend `SoundId`/`SOUNDS` in `src/lib/audio.ts` + synthesis pattern; update docs;
  bump MINOR.
- **Window/geometry changes:** main constants `MIN_W/MAX_W/BASE_W/BASE_H`, `src/lib/storage.ts`
  (`WIDGET_MIN_W/MAX_W`), `Widget.tsx` (`fruitBox`, `winHeight`, grip positioning), docs must match.
- **Icon change:** regenerate all sizes; keep transparency and tight crop; rebuild `dist:dir`.

## 6. Build, test and verification commands

```bash
npx tsc --noEmit                 # must pass (strict, noUnusedLocals/Parameters)
node --check electron/main.cjs   # syntax
node --check electron/preload.cjs
npm run build                    # Vite single-file build
npm run dist:dir                 # rebuild release/linux-unpacked (verify packaged app)
```

- Dev desktop: `npm run electron:dev` (Vite + Electron; restart after main/preload edits).
- Unpacked run without installers: `./release/linux-unpacked/react-vite-tailwind`.
- Do **not** run `dist:linux`/`dist:all` (AppImage/deb/snap) unless the user asks — `dist:dir` is
  enough for local testing.
- Manual checks when touching UI/IPC: drag across screen, hover controls, play/pause sound, resize
  grip, lock/pin, open Settings (frame/min/max/resize), settings sync both ways, right-click menu,
  tray commands, completion alarm/notification, persistence across restart.
- **Main/preload and icon changes are not hot-reloaded** — tell the user to restart `electron:dev`.
- Electron binary issue: `pnpm-workspace.yaml` needs `allowBuilds: electron: true` (and
  `esbuild: true`). If the binary is missing, run Electron's `install.js` inside its pnpm package dir
  (see README troubleshooting) instead of deleting `node_modules` blindly.

## 7. Gotchas checklist

- `data-no-drag` only on buttons/grip, never on the controls overlay container.
- `overflow-hidden` on widget root and fruit wrapper; no glow/shadow; `groundShadow={false}`.
- `winHeight = fruitBox + 6`; no dock strip; context menu must stay outside clipped root.
- Settings window must remain a normal framed window (resizable/minimizable/maximizable).
- `usePomodoro` exists in both widget and browser apps; settings uses `useRemoteTimer` only.
- React StrictMode is on — avoid side effects in render; cleanup listeners/audio.
- TypeScript is strict; no unused imports/vars.
- `src/components/Docs.tsx` holds illustrative static reference snippets and may lag behind real
  files; treat `README.md`, `AGENTS.md` and actual code as the source of truth.
- Existing `package-lock.json` + `pnpm-lock.yaml` both exist; pnpm is primary.
- Do not `pkill -f` generic strings like `"vite --port ..."` in test commands — it can kill your own
  shell; kill by PID.
