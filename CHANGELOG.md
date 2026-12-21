# Changelog

All notable changes to FruityTimer are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [1.2.0] — 2026-12-21

### Added

- GitHub Actions release workflow (`.github/workflows/release.yml`): tag-triggered (`v*`) and
  manual (`workflow_dispatch`) cross-platform build on Windows/macOS/Linux, uploading installers as
  artifacts and publishing a single GitHub Release with auto-generated notes.
- README "Downloads" section with a per-platform download table and unsigned-build warnings.

### Changed

- Installer targets trimmed to clearly-identifiable user-facing installers: Linux AppImage + deb
  (dropped snap), Windows NSIS (dropped portable), macOS dmg (dropped zip).
- Installer filenames now include the OS and architecture:
  `${productName}-${version}-${os}-${arch}.${ext}` (e.g. `FruityTimer-1.2.0-windows-x64.exe`).

### Fixed

- `dist:linux` / `dist:win` / `dist:mac` npm scripts now match the trimmed targets.

## [1.1.0] — 2026-12-21

### Added

- Two-window architecture: transparent always-on-top fruit widget (`?view=widget`) and a normal
  resizable/minimizable/maximizable settings window (`?view=settings`), synced over a main-process
  IPC relay.
- Pointer-driven dragging using screen coordinates (works across monitors) and in-fruit resize grip
  with persisted geometry (`widget-state.json`).
- In-fruit control overlay (lock, pin, settings, play/pause, reset, skip, support, themes) replacing
  the old dock box; lock disables drag and hides the grip.
- Play/pause UI sounds (`src/lib/uiSounds.ts`) and autoplay policy for tray/global-shortcut starts.
- Transparent, tightly-cropped tomato app icon across all sizes, favicon, tray icon and window icon.
- App version read dynamically from `package.json` via `app:version` IPC and Vite `__APP_VERSION__`.
- Version bump scripts (`version:patch/minor/major`), `README.md`, `AGENTS.md` and this changelog.

### Changed

- Settings layout is responsive and runs in its own window with full native window controls.
- Widget window is transparent, shadow-free and clipped (`overflow-hidden`, `groundShadow={false}`),
  sized to the fruit only (`fruitBox + 6`).
- Settings are editable from either window and stay in sync; timer snapshots flow from widget to
  settings every 250 ms.

### Fixed

- Widget dragging blocked by `data-no-drag` on the full controls overlay (now only on buttons).
- Resize grip hidden/unusable on small sizes (now subtly visible inside the fruit, 24 px).
- Red glow/shadow behind transparent widget (removed ambient glow, drop shadow and ground shadow).
- Electron binary not installed under pnpm (`pnpm-workspace.yaml` `allowBuilds: electron: true`).
- Tray icon missing in packaged builds (icon now lives in `electron/icon.png`, included in asar).
