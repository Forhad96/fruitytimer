import { SETTINGS_KEY, HISTORY_KEY, migrateLegacyKeys } from "./app";
import { FRUITS, type FruitId } from "./themes";
import type { SoundId } from "./audio";

const FRUIT_IDS = FRUITS.map((f) => f.id) as FruitId[];

export type ModePref = "dark" | "light" | "system";

export interface Settings {
  fruit: FruitId;
  /** on-screen width of the floating widget in px (height derives from it) */
  widgetWidth: number;
  /** UI colour scheme */
  mode: ModePref;
  /** paint panels + controls with the active fruit colour */
  tintUi: boolean;
  focusMinutes: number;
  breakMinutes: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  sound: SoundId;
  volume: number;
  alarmRepeat: number;
  notifications: boolean;
  alwaysOnTop: boolean;
  showSeconds: boolean;
  opacity: number;
  scale: number;
  task: string;
}

export interface SessionRecord {
  id: string;
  minutes: number;
  kind: "focus" | "break";
  task: string;
  endedAt: number;
}

/** Matches MIN_W / MAX_W in components/Widget.tsx */
export const WIDGET_MIN_W = 88;
export const WIDGET_MAX_W = 520;
export const clampWidgetWidth = (w: number) =>
  Math.round(Math.min(WIDGET_MAX_W, Math.max(WIDGET_MIN_W, w)));

export const DEFAULT_SETTINGS: Settings = {
  fruit: "tomato",
  widgetWidth: 300,
  mode: "dark",
  tintUi: false,
  focusMinutes: 25,
  breakMinutes: 5,
  autoStartBreaks: true,
  autoStartFocus: false,
  sound: "bell",
  volume: 0.7,
  alarmRepeat: 2,
  notifications: true,
  alwaysOnTop: true,
  showSeconds: true,
  opacity: 1,
  scale: 1,
  task: "",
};

export function loadSettings(): Settings {
  migrateLegacyKeys(); // preserves themes/presets from the pre-rename build
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<Settings>;
    // drop unknown fruit ids from older builds
    if (parsed.fruit && !FRUIT_IDS.includes(parsed.fruit)) delete parsed.fruit;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* storage may be unavailable */
  }
}

export function loadHistory(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SessionRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(h: SessionRecord[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(-60)));
  } catch {
    /* ignore */
  }
}

export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export function focusMinutesToday(history: SessionRecord[]) {
  const start = startOfToday();
  return history
    .filter((h) => h.kind === "focus" && h.endedAt >= start)
    .reduce((sum, h) => sum + h.minutes, 0);
}
