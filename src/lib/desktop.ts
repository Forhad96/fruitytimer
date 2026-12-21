/**
 * Typed surface of the API exposed by electron/preload.cjs as
 * `window.fruityTimer`. In the browser preview every method is a graceful
 * no-op so the exact same React code runs on the web, in `electron:dev` and
 * inside a packaged build.
 */
export interface DesktopBridge {
  platform: NodeJS.Platform | "browser";
  version: string;
  versions: { electron?: string; node?: string; chrome?: string };
  isDesktop: boolean;
  minimize: () => void;
  close: () => void;
  quit: () => void;
  setAlwaysOnTop: (v: boolean) => void;
  moveBy: (dx: number, dy: number) => void;
  dragStart: (x?: number, y?: number) => void;
  dragMove: (x?: number, y?: number) => void;
  dragEnd: () => void;
  resizeTo: (w: number, h: number) => void;
  openSettings: () => void;
  closeSettings: () => void;
  openSupport: () => void;
  openExternal: (url: string) => void;
  showNotification: (title: string, body: string) => void;
  send: (channel: string, data: unknown) => void;
  on: (channel: string, cb: (data: any) => void) => () => void;
  onCommand: (cb: (cmd: string) => void) => () => void;
}

const noop = () => {};

/** Legacy bridge name from the pre-rename build. */
const LEGACY_BRIDGE_KEY = "fruitPomodoro";
const BRIDGE_KEY = "fruityTimer";

const browserBridge: DesktopBridge = {
  platform: "browser",
  version: typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.0.0",
  versions: {},
  isDesktop: false,
  minimize: noop,
  close: noop,
  quit: noop,
  setAlwaysOnTop: noop,
  moveBy: noop,
  dragStart: noop,
  dragMove: noop,
  dragEnd: noop,
  resizeTo: noop,
  openSettings: noop,
  closeSettings: noop,
  openSupport: noop,
  openExternal: noop,
  showNotification: noop,
  send: noop,
  on: () => noop,
  onCommand: () => noop,
};

function resolveBridge(): DesktopBridge {
  const w = window as unknown as Record<string, Partial<DesktopBridge> | undefined>;
  const candidate = w[BRIDGE_KEY] ?? w[LEGACY_BRIDGE_KEY];
  if (!candidate) return browserBridge;
  return {
    ...browserBridge,
    ...candidate,
    isDesktop: true,
  } as DesktopBridge;
}

export const desktop = resolveBridge();

/** Fire a native OS notification, falling back to the Web Notification API. */
export async function notify(title: string, body: string) {
  if (desktop.isDesktop) {
    desktop.showNotification(title, body);
    return;
  }
  if (typeof Notification === "undefined") return;
  try {
    if (Notification.permission === "granted") new Notification(title, { body });
    else if (Notification.permission !== "denied") {
      const p = await Notification.requestPermission();
      if (p === "granted") new Notification(title, { body });
    }
  } catch {
    /* notifications are best-effort */
  }
}
