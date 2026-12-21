/**
 * FruityTimer — preload script
 * -------------------------------
 * Bridges the sandboxed renderer to the main process with a narrow,
 * typed surface: `window.fruityTimer`. No Node APIs leak into the page.
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("fruityTimer", {
  isDesktop: true,
  platform: process.platform,
  version: ipcRenderer.sendSync("app:version"),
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
  /** Drag the frameless window by a pixel delta (kept for compatibility). */
  moveBy: (dx, dy) => ipcRenderer.send("win:move", dx, dy),
  /** Pointer-driven drag: main moves the window using the real cursor point. */
  dragStart: (x, y) => ipcRenderer.send("win:drag-start", x, y),
  dragMove: (x, y) => ipcRenderer.send("win:drag-move", x, y),
  dragEnd: () => ipcRenderer.send("win:drag-end"),
  resizeTo: (w, h) => ipcRenderer.send("win:resize", w, h),

  // windows
  openSettings: () => ipcRenderer.send("ui:open-settings"),
  closeSettings: () => ipcRenderer.send("settings:close"),
  openSupport: () => ipcRenderer.send("ui:open-support"),

  // shell + system
  openExternal: (url) => ipcRenderer.send("shell:open-external", url),
  showNotification: (title, body) => ipcRenderer.send("app:notify", { title, body }),

  // state relay between windows
  send: (channel, data) => ipcRenderer.send("bridge:send", channel, data),
  on: (channel, cb) => {
    const listener = (_event, ch, data) => {
      if (ch === channel) cb(data);
    };
    ipcRenderer.on("bridge:receive", listener);
    return () => ipcRenderer.removeListener("bridge:receive", listener);
  },

  // tray / global-shortcut commands pushed from the main process
  onCommand: (cb) => {
    const listener = (_event, cmd) => cb(cmd);
    ipcRenderer.on("command", listener);
    return () => ipcRenderer.removeListener("command", listener);
  },
});
