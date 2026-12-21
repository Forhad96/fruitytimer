import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { APP_TITLE } from "./app";
import { alarm, type SoundId } from "./audio";
import { uiSounds } from "./uiSounds";
import { notify } from "./desktop";
import type { Settings, SessionRecord } from "./storage";
import { loadHistory, saveHistory } from "./storage";

export type Phase = "idle" | "running" | "paused" | "finished";
export type Mode = "focus" | "break";

export interface PomodoroApi {
  phase: Phase;
  mode: Mode;
  durationMs: number;
  remainingMs: number;
  progress: number;
  display: string;
  history: SessionRecord[];
  start: () => void;
  pause: () => void;
  toggle: () => void;
  reset: () => void;
  skip: () => void;
  setMode: (m: Mode) => void;
  setMinutes: (m: number, mode?: Mode) => void;
  clearHistory: () => void;
}

const clampMs = (minutes: number) => Math.max(1, Math.min(180, minutes)) * 60_000;

function format(ms: number, showSeconds: boolean) {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  if (!showSeconds && m >= 1) {
    // round up so the widget never shows a discouraging 0
    const mm = s > 0 ? m + 1 : m;
    return `${mm}m`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Timestamp-driven countdown. We never accumulate intervals, so the timer
 * stays accurate even when the OS throttles background timers (Electron
 * windows often get throttled when not focused).
 */
export function usePomodoro(settings: Settings): PomodoroApi {
  const [mode, setModeState] = useState<Mode>("focus");
  const [phase, setPhase] = useState<Phase>("idle");
  const [durationMs, setDurationMs] = useState(() => clampMs(settings.focusMinutes));
  const [remainingMs, setRemainingMs] = useState(() => clampMs(settings.focusMinutes));
  const [history, setHistory] = useState<SessionRecord[]>(() => loadHistory());

  const endsAtRef = useRef<number>(0);
  const remainingRef = useRef<number>(remainingMs);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  /* keep the idle duration in sync when the user changes the preset minutes */
  useEffect(() => {
    if (phaseRef.current !== "idle") return;
    const target = clampMs(modeRef.current === "focus" ? settings.focusMinutes : settings.breakMinutes);
    setDurationMs(target);
    setRemainingMs(target);
    remainingRef.current = target;
  }, [settings.focusMinutes, settings.breakMinutes]);

  /* ticker */
  useEffect(() => {
    if (phase !== "running") return;
    let raf = 0;
    const loop = () => {
      const left = endsAtRef.current - Date.now();
      if (left <= 0) {
        remainingRef.current = 0;
        setRemainingMs(0);
        complete();
        return;
      }
      remainingRef.current = left;
      setRemainingMs(left);
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const recordSession = useCallback((minutes: number, kind: Mode, task: string) => {
    const entry: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      minutes,
      kind,
      task,
      endedAt: Date.now(),
    };
    setHistory((prev) => {
      const next = [...prev, entry].slice(-60);
      saveHistory(next);
      return next;
    });
  }, []);

  /** Jump to another phase, optionally auto-starting right after. */
  const switchTo = useCallback((next: Mode, autostart = false) => {
    const ms = clampMs(
      next === "focus" ? settingsRef.current.focusMinutes : settingsRef.current.breakMinutes,
    );
    setModeState(next);
    setDurationMs(ms);
    remainingRef.current = ms;
    setRemainingMs(ms);
    if (autostart) {
      window.setTimeout(() => {
        endsAtRef.current = Date.now() + ms;
        setPhase("running");
      }, 400);
    } else {
      setPhase("idle");
    }
  }, []);

  const complete = useCallback(() => {
    setPhase("finished");
    const s = settingsRef.current;
    const minutes = Math.round(durationMs / 60_000);
    if (mode === "focus") recordSession(minutes, "focus", s.task || "Focus");
    alarm.play(s.sound as SoundId, s.volume);
    if (s.notifications) {
      notify(
        mode === "focus" ? "🍅 Focus session complete" : "☕ Break over",
        mode === "focus"
          ? `Nice — ${minutes} min logged. Time for a ${s.breakMinutes} min break.`
          : "Break finished. Ready for another round?",
      );
    }
    document.title =
      mode === "focus" ? `✅ Focus complete — ${APP_TITLE}` : `⏰ Break over — ${APP_TITLE}`;
    /* chained phases: focus -> break -> focus */
    const next: Mode | null =
      mode === "focus"
        ? s.autoStartBreaks
          ? "break"
          : null
        : s.autoStartFocus
          ? "focus"
          : null;
    if (next) window.setTimeout(() => switchTo(next, true), 2200);
  }, [durationMs, mode, recordSession, switchTo]);

  const start = useCallback(() => {
    const base = remainingRef.current > 0 ? remainingRef.current : durationMs;
    endsAtRef.current = Date.now() + base;
    setPhase("running");
    document.title = APP_TITLE;
    uiSounds.start(settingsRef.current.volume);
  }, [durationMs]);

  const pause = useCallback(() => {
    remainingRef.current = Math.max(0, endsAtRef.current - Date.now());
    setRemainingMs(remainingRef.current);
    setPhase("paused");
    uiSounds.pause(settingsRef.current.volume);
  }, []);

  const reset = useCallback(() => {
    remainingRef.current = durationMs;
    setRemainingMs(durationMs);
    setPhase("idle");
    alarm.stop();
    document.title = APP_TITLE;
  }, [durationMs]);

  const toggle = useCallback(() => {
    if (phase === "running") pause();
    else if (phase === "finished") {
      remainingRef.current = durationMs;
      setRemainingMs(durationMs);
      start();
    } else start();
  }, [phase, pause, start, durationMs]);

  const skip = useCallback(() => {
    alarm.stop();
    switchTo(mode === "focus" ? "break" : "focus", false);
  }, [mode, switchTo]);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    setPhase("idle");
    alarm.stop();
  }, []);

  const setMinutes = useCallback(
    (m: number, which?: Mode) => {
      const target = which ?? mode;
      const ms = clampMs(m);
      setModeState(target);
      setDurationMs(ms);
      remainingRef.current = ms;
      setRemainingMs(ms);
      setPhase("idle");
      alarm.stop();
    },
    [mode],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  const display = useMemo(
    () => format(remainingMs, settings.showSeconds || phase === "idle"),
    [remainingMs, settings.showSeconds, phase],
  );

  const progress = useMemo(
    () => (durationMs <= 0 ? 0 : Math.min(1, Math.max(0, 1 - remainingMs / durationMs))),
    [remainingMs, durationMs],
  );

  /* spacebar shortcut */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      } else if (e.key.toLowerCase() === "r") reset();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, reset]);

  return {
    phase,
    mode,
    durationMs,
    remainingMs,
    progress,
    display,
    history,
    start,
    pause,
    toggle,
    reset,
    skip,
    setMode,
    setMinutes,
    clearHistory,
  };
}


