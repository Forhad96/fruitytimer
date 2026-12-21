/**
 * FruityTimer — app identity
 * --------------------------
 * Single source of truth for every user-facing mention of the product name.
 * Import these instead of hardcoding strings so a rename is a one-line edit.
 */
export const APP_NAME = "FruityTimer";
export const APP_EMOJI = "🍓";
/** Used for <title>, notifications and the window title. */
export const APP_TITLE = `${APP_EMOJI} ${APP_NAME}`;

/** electron-builder `appId` (reverse-DNS). Must match electron-builder.yml. */
export const APP_ID = "com.fruitytimer.app";
/** Lowercase, no spaces — used for the Linux .desktop StartupWMClass. */
export const APP_SLUG = "fruitytimer";
/** Version tag on the storage keys; bump to invalidate old data. */
export const STORAGE_VERSION = "v1";

export const SETTINGS_KEY = `${APP_SLUG}:settings:${STORAGE_VERSION}`;
export const HISTORY_KEY = `${APP_SLUG}:history:${STORAGE_VERSION}`;

/**
 * Pre-rename keys. Read once on boot so existing users keep their themes,
 * presets and history; then re-written under the new keys.
 */
export const LEGACY_KEYS = {
  settings: "fruit-pomodoro:settings:v1",
  history: "fruit-pomodoro:history:v1",
} as const;

/** One-time migration: copy legacy `fruit-pomodoro:*` data to the new keys. */
export function migrateLegacyKeys() {
  try {
    for (const [key, legacy] of [
      [SETTINGS_KEY, LEGACY_KEYS.settings],
      [HISTORY_KEY, LEGACY_KEYS.history],
    ] as const) {
      if (localStorage.getItem(key) === null) {
        const old = localStorage.getItem(legacy);
        if (old !== null) localStorage.setItem(key, old);
      }
    }
  } catch {
    /* storage unavailable — nothing to migrate */
  }
}
