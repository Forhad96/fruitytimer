import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Volume2,
  Bell,
  Sparkles,
  Clock,
  Power,
  Package,
  SwatchBook,
  Sun,
  Moon,
  Monitor,
  Heart,
  Coffee,
} from "lucide-react";
import { Widget } from "@/components/Widget";
import { SettingsPanel, type Tab } from "@/components/SettingsPanel";
import { Docs } from "@/components/Docs";
import { alarm, type SoundId } from "@/lib/audio";
import { desktop } from "@/lib/desktop";
import { FRUITS, fruitById } from "@/lib/themes";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type Settings,
} from "@/lib/storage";
import { usePomodoro, type PomodoroApi } from "@/lib/usePomodoro";
import { APP_NAME } from "@/lib/app";
import { SOCIALS } from "@/lib/links";
import { SupportDialog } from "@/components/SupportDialog";
import { SocialIcon } from "@/components/BrandIcons";
import { cn } from "@/utils/cn";

type View = "widget" | "settings" | null;

function currentView(): View {
  try {
    const v = new URLSearchParams(window.location.search).get("view");
    return v === "widget" || v === "settings" ? v : null;
  } catch {
    return null;
  }
}

export default function App() {
  const view = currentView();
  if (desktop.isDesktop && view === "widget") return <WidgetApp />;
  if (desktop.isDesktop && view === "settings") return <SettingsApp />;
  return <BrowserApp />;
}

/* ================================================================== *
 *  Shared hooks
 * ================================================================== */

/** Settings state kept in sync across the widget and settings windows. */
function useSyncedSettings() {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      if (desktop.isDesktop) desktop.send("settings", next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!desktop.isDesktop) return;
    return desktop.on("settings", (incoming: Settings) => {
      if (!incoming || typeof incoming !== "object") return;
      saveSettings(incoming);
      setSettings(incoming);
    });
  }, []);

  return [settings, update] as const;
}

/** Colour-scheme + fruit accent CSS variables. */
function useTheme(settings: Settings) {
  const theme = useMemo(() => fruitById(settings.fruit), [settings.fruit]);
  const [systemDark, setSystemDark] = useState(
    () => typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches,
  );

  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const isDark = settings.mode === "system" ? systemDark : settings.mode === "dark";

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = isDark ? "dark" : "light";
    root.style.colorScheme = isDark ? "dark" : "light";
  }, [isDark]);

  const accent = isDark ? theme.palette.via : theme.palette.to;
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--accent", accent);
    /* the fruit's own ink colour guarantees readable text on accent fills */
    root.style.setProperty("--accent-fg", theme.palette.ink);
    root.style.setProperty(
      "--panel-solid",
      isDark ? "rgba(11,11,13,0.9)" : "rgba(255,255,255,0.9)",
    );
  }, [accent, theme.palette.ink, isDark]);

  return { theme, isDark };
}

/* ================================================================== *
 *  Desktop widget window (the floating overlay)
 * ================================================================== */

function WidgetApp() {
  const [settings, update] = useSyncedSettings();
  useTheme(settings);
  const timer = usePomodoro(settings);
  const timerRef = useRef(timer);
  timerRef.current = timer;

  useEffect(() => {
    alarm.repeat = settings.alarmRepeat;
    alarm.setVolume(settings.volume);
  }, [settings.alarmRepeat, settings.volume]);

  /* Broadcast timer state to the settings window + accept its commands. */
  const snapshot = useCallback(
    (): Pick<
      PomodoroApi,
      "phase" | "mode" | "durationMs" | "remainingMs" | "progress" | "display" | "history"
    > => {
      const t = timerRef.current;
      return {
        phase: t.phase,
        mode: t.mode,
        durationMs: t.durationMs,
        remainingMs: t.remainingMs,
        progress: t.progress,
        display: t.display,
        history: t.history,
      };
    },
    [],
  );

  useEffect(() => {
    if (!desktop.isDesktop) return;
    const push = () => desktop.send("timer-state", snapshot());
    push();
    const id = window.setInterval(push, 250);
    const offReq = desktop.on("timer-request", push);
    const offAct = desktop.on("timer-action", (a: TimerAction) => {
      const t = timerRef.current;
      if (!a || typeof a !== "object") return;
      switch (a.type) {
        case "toggle":
          t.toggle();
          break;
        case "start":
          t.start();
          break;
        case "pause":
          t.pause();
          break;
        case "reset":
          t.reset();
          break;
        case "skip":
          t.skip();
          break;
        case "set-minutes":
          t.setMinutes(a.minutes ?? settings.focusMinutes, a.mode);
          break;
        case "set-mode":
          if (a.mode) t.setMode(a.mode);
          break;
        case "clear-history":
          t.clearHistory();
          break;
      }
      window.setTimeout(push, 0);
    });
    return () => {
      window.clearInterval(id);
      offReq();
      offAct();
    };
  }, [snapshot, settings.focusMinutes]);

  /* Tray menu + global shortcuts arrive here from the main process. */
  useEffect(() => {
    if (!desktop.isDesktop) return;
    return desktop.onCommand((cmd) => {
      const t = timerRef.current;
      if (cmd === "toggle") t.toggle();
      else if (cmd === "reset") t.reset();
      else if (cmd === "skip") t.skip();
      else if (cmd === "settings") desktop.openSettings();
      else if (cmd.startsWith("theme:")) update({ fruit: cmd.slice(6) as Settings["fruit"] });
      else if (cmd.startsWith("mode:")) update({ mode: cmd.slice(5) as Settings["mode"] });
    });
  }, [update]);

  return (
    <div className="h-full w-full overflow-hidden bg-transparent">
      <Widget
        floating
        timer={timer}
        settings={settings}
        update={update}
        onOpenSettings={() => desktop.openSettings()}
        onOpenSupport={() => desktop.openSupport()}
        onQuit={() => desktop.quit()}
      />
    </div>
  );
}

/* ================================================================== *
 *  Settings window (normal responsive window)
 * ================================================================== */

type TimerAction =
  | { type: "toggle" }
  | { type: "start" }
  | { type: "pause" }
  | { type: "reset" }
  | { type: "skip" }
  | { type: "set-minutes"; minutes?: number; mode?: "focus" | "break" }
  | { type: "set-mode"; mode: "focus" | "break" }
  | { type: "clear-history" };

type TimerSnapshot = Pick<
  PomodoroApi,
  "phase" | "mode" | "durationMs" | "remainingMs" | "progress" | "display" | "history"
>;

const EMPTY_TIMER: TimerSnapshot = {
  phase: "idle",
  mode: "focus",
  durationMs: 25 * 60_000,
  remainingMs: 25 * 60_000,
  progress: 0,
  display: "25:00",
  history: [],
};

/** PomodoroApi adapter that forwards actions to the widget (timer owner). */
function useRemoteTimer(): PomodoroApi {
  const [snap, setSnap] = useState<TimerSnapshot>(EMPTY_TIMER);

  useEffect(() => {
    if (!desktop.isDesktop) return;
    const off = desktop.on("timer-state", (s: TimerSnapshot) => {
      if (s && typeof s === "object" && Array.isArray(s.history)) setSnap(s);
    });
    desktop.send("timer-request", true);
    return off;
  }, []);

  const act = useCallback((action: TimerAction) => {
    if (desktop.isDesktop) desktop.send("timer-action", action);
  }, []);

  return useMemo<PomodoroApi>(
    () => ({
      ...snap,
      start: () => act({ type: "start" }),
      pause: () => act({ type: "pause" }),
      toggle: () => act({ type: "toggle" }),
      reset: () => act({ type: "reset" }),
      skip: () => act({ type: "skip" }),
      setMode: (mode) => act({ type: "set-mode", mode }),
      setMinutes: (minutes, mode) => act({ type: "set-minutes", minutes, mode }),
      clearHistory: () => act({ type: "clear-history" }),
    }),
    [snap, act],
  );
}

function SettingsApp() {
  const [settings, update] = useSyncedSettings();
  const { theme } = useTheme(settings);
  const timer = useRemoteTimer();
  const [tab, setTab] = useState<Tab>("theme");
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    alarm.repeat = settings.alarmRepeat;
    alarm.setVolume(settings.volume);
  }, [settings.alarmRepeat, settings.volume]);

  useEffect(() => {
    return desktop.onCommand((cmd) => {
      if (cmd === "support") setSupportOpen(true);
    });
  }, []);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden text-fg">
      {/* desktop backdrop */}
      <div className="absolute inset-0" style={{ background: "var(--desktop-base)" }} />
      <div
        className="absolute inset-0"
        style={{ background: "var(--desktop-mesh)", filter: "var(--desktop-filter)" }}
      />
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
        style={{ backgroundImage: "var(--grain)" }}
      />
      <div className="absolute inset-0" style={{ background: "var(--desktop-wash)" }} />

      <header
        className="relative z-10 flex h-9 shrink-0 items-center justify-between border-b border-line px-3 text-[11px] text-soft backdrop-blur-md"
        style={{ background: "var(--w-chrome-bg)" }}
      >
        <span className="flex items-center gap-2">
          <span className="text-sm">{theme.emoji}</span>
          <span className="font-medium text-fg">{APP_NAME}</span>
          <span className="hidden sm:inline">· Settings</span>
        </span>
        <span className="flex items-center gap-3">
          <ModeSwitch settings={settings} update={update} compact />
          <LiveClock />
        </span>
      </header>

      <main className="relative z-10 min-h-0 flex-1 overflow-hidden p-3 sm:p-4">
        <div className="mx-auto flex h-full w-full max-w-5xl gap-4">
          <aside className="hidden w-[258px] shrink-0 flex-col gap-3 overflow-y-auto xl:flex">
            <div
              className={cn(
                "shrink-0 rounded-2xl border border-line p-4 shadow-2xl backdrop-blur-xl",
                settings.tintUi && "accent-wash",
              )}
              style={{ background: "var(--bg-panel)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="grid h-11 w-11 place-items-center rounded-xl text-xl shadow-lg"
                  style={{ background: theme.palette.chip }}
                >
                  {theme.emoji}
                </div>
                <div>
                  <h1 className="text-sm font-semibold leading-tight">{APP_NAME}</h1>
                  <p className="text-[11px] text-dim">Floating desktop focus timer</p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <RailStat label="Mode" value={timer.mode === "focus" ? theme.mode : "Break"} />
                <RailStat label="Left" value={timer.display} />
                <RailStat
                  label="Today"
                  value={`${timer.history
                    .filter((h) => h.kind === "focus")
                    .reduce((s, h) => s + h.minutes, 0)}m`}
                />
              </div>
            </div>

            <div
              className="min-w-0 shrink-0 overflow-hidden rounded-2xl border border-line p-3 shadow-xl backdrop-blur-xl"
              style={{ background: "var(--bg-panel)" }}
            >
              <p className="mb-2 px-0.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-dim">
                Connect
              </p>
              <div className="grid min-w-0 grid-cols-3 gap-1.5">
                {SOCIALS.map((soc) => (
                  <a
                    key={soc.id}
                    href={soc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`${soc.label} — ${soc.handle}`}
                    className="flex min-w-0 flex-col items-center gap-1 rounded-xl border border-line bg-card px-1 py-2 transition hover:-translate-y-0.5 hover:border-line2"
                  >
                    <span className="shrink-0 text-soft">
                      <SocialIcon id={soc.id} size={17} />
                    </span>
                    <span className="w-full truncate text-center text-[9.5px] font-medium text-soft">
                      {soc.label}
                    </span>
                  </a>
                ))}
              </div>
              <button
                onClick={() => setSupportOpen(true)}
                className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[11.5px] font-semibold shadow transition active:scale-[0.99]"
                style={{ background: "var(--accent)", color: "var(--accent-fg)" }}
              >
                <Coffee className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Support this app</span>
              </button>
            </div>
          </aside>

          <section className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-line shadow-2xl">
            <SettingsPanel
              settings={settings}
              update={update}
              timer={timer}
              tab={tab}
              onTab={setTab}
              onOpenSupport={() => setSupportOpen(true)}
              onClose={() => desktop.closeSettings()}
            />
          </section>
        </div>
      </main>

      {supportOpen && <SupportDialog onClose={() => setSupportOpen(false)} />}
    </div>
  );
}

/* ================================================================== *
 *  Browser preview (unchanged single-window demo)
 * ================================================================== */

function BrowserApp() {
  const [settings, update] = useSyncedSettings();
  const [panelOpen, setPanelOpen] = useState(true);
  const [tab, setTab] = useState<Tab>("theme");
  const [docsOpen, setDocsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const timer = usePomodoro(settings);
  const { theme } = useTheme(settings);

  useEffect(() => {
    alarm.repeat = settings.alarmRepeat;
    alarm.setVolume(settings.volume);
  }, [settings.alarmRepeat, settings.volume]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  }, []);

  const onQuit = useCallback(() => {
    if (desktop.isDesktop) {
      desktop.quit();
      return;
    }
    flash("In the packaged build this calls app.quit() and removes the tray icon.");
  }, [flash]);

  /* Tray menu + global shortcuts arrive here from the main process. */
  const timerRef = useRef(timer);
  timerRef.current = timer;
  useEffect(() => {
    if (!desktop.isDesktop) return;
    const off = desktop.onCommand((cmd) => {
      const t = timerRef.current;
      if (cmd === "toggle") t.toggle();
      else if (cmd === "reset") t.reset();
      else if (cmd === "skip") t.skip();
      else if (cmd === "settings") setPanelOpen(true);
      else if (cmd.startsWith("theme:")) update({ fruit: cmd.slice(6) as Settings["fruit"] });
      else if (cmd.startsWith("mode:")) update({ mode: cmd.slice(5) as Settings["mode"] });
    });
    return () => void off();
  }, [update]);

  return (
    <div className="app-shell relative h-full w-full overflow-hidden text-fg">
      {/* ---------- fake OS desktop ---------- */}
      {/* Pure-CSS gradient mesh: zero binary assets, so the build can never
          fail on a missing image. Tinted subtly by the active fruit. */}
      <div className="absolute inset-0" style={{ background: "var(--desktop-base)" }} />
      <div
        className="absolute inset-0"
        style={{ background: "var(--desktop-mesh)", filter: "var(--desktop-filter)" }}
      />
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-overlay"
        style={{ backgroundImage: "var(--grain)" }}
      />
      <div className="absolute inset-0" style={{ background: "var(--desktop-wash)" }} />

      {/* top system bar */}
      <div
        className="absolute inset-x-0 top-0 z-30 flex h-8 items-center justify-between border-b border-line px-4 text-[11px] text-soft backdrop-blur-md"
        style={{ background: "var(--w-chrome-bg)" }}
      >
        <span className="flex items-center gap-2">
          <span className="text-sm">{theme.emoji}</span>
          <span className="font-medium text-fg">{APP_NAME}</span>
          <span className="hidden sm:inline">
            · {desktop.isDesktop ? `Electron · ${desktop.platform}` : "renderer preview"}
          </span>
        </span>
        <span className="flex items-center gap-3.5">
          <ModeSwitch settings={settings} update={update} compact />
          <span className="hidden items-center gap-1.5 md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            always on top
          </span>
          <LiveClock />
        </span>
      </div>

      {/* left rail — capped to the viewport and scrollable so the Connect
          card can never be pushed off-screen on short displays */}
      <aside className="float-in rail absolute left-4 top-14 z-30 flex max-h-[calc(100dvh-4.75rem)] w-[288px] flex-col gap-3 overflow-y-auto overflow-x-hidden pb-1 pr-1">
        <div
          className={cn(
            "shrink-0 rounded-2xl border border-line p-4 shadow-2xl backdrop-blur-xl",
            settings.tintUi && "accent-wash",
          )}
          style={{ background: "var(--bg-panel)" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="grid h-11 w-11 place-items-center rounded-xl text-xl shadow-lg"
              style={{ background: theme.palette.chip }}
            >
              {theme.emoji}
            </div>
            <div>
              <h1 className="text-sm font-semibold leading-tight">{APP_NAME}</h1>
              <p className="text-[11px] text-dim">Floating desktop focus timer</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <RailStat label="Mode" value={timer.mode === "focus" ? theme.mode : "Break"} />
            <RailStat label="Left" value={timer.display} />
            <RailStat
              label="Today"
              value={`${timer.history
                .filter((h) => h.kind === "focus")
                .reduce((s, h) => s + h.minutes, 0)}m`}
            />
          </div>

          <div className="mt-4 space-y-1.5">
            <RailButton
              icon={<SwatchBook className="h-3.5 w-3.5" />}
              label="Theme gallery"
              hint={`${FRUITS.length} fruits · light / dark`}
              onClick={() => {
                setPanelOpen(true);
                setTab("theme");
              }}
              active={panelOpen}
            />
            <RailButton
              icon={<BookOpen className="h-3.5 w-3.5" />}
              label="Desktop build kit"
              hint="Electron main · preload · packaging"
              onClick={() => setDocsOpen(true)}
            />
            <RailButton
              icon={<Heart className="h-3.5 w-3.5" />}
              label="Buy Me a Coffee"
              hint="or SupportKori for Bangladesh"
              accent
              onClick={() => setSupportOpen(true)}
            />
            <RailButton
              icon={<Bell className="h-3.5 w-3.5" />}
              label="Test alarm"
              hint={settings.sound}
              onClick={() => {
                alarm.preview(settings.sound as SoundId, settings.volume);
                flash(`Previewing “${settings.sound}” at ${Math.round(settings.volume * 100)}%`);
              }}
            />
            <RailButton
              icon={<Volume2 className="h-3.5 w-3.5" />}
              label="Toggle seconds"
              hint={settings.showSeconds ? "showing mm:ss" : "minutes only"}
              onClick={() => update({ showSeconds: !settings.showSeconds })}
            />
            <RailButton
              icon={<Power className="h-3.5 w-3.5" />}
              label="Quit app"
              hint="app.quit()"
              onClick={onQuit}
            />
          </div>
        </div>

        {/* social profiles + support */}
        <div
          className="min-w-0 shrink-0 overflow-hidden rounded-2xl border border-line p-3 shadow-xl backdrop-blur-xl"
          style={{ background: "var(--bg-panel)" }}
        >
          <p className="mb-2 px-0.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-dim">
            Connect
          </p>
          {/* grid-cols-3 + truncate keeps long network names inside their tile */}
          <div className="grid min-w-0 grid-cols-3 gap-1.5">
            {SOCIALS.map((soc) => (
              <a
                key={soc.id}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                title={`${soc.label} — ${soc.handle}`}
                className="flex min-w-0 flex-col items-center gap-1 rounded-xl border border-line bg-card px-1 py-2 transition hover:-translate-y-0.5 hover:border-line2"
              >
                <span className="shrink-0 text-soft">
                  <SocialIcon id={soc.id} size={17} />
                </span>
                <span className="w-full truncate text-center text-[9.5px] font-medium text-soft">
                  {soc.label}
                </span>
              </a>
            ))}
          </div>
          <button
            onClick={() => setSupportOpen(true)}
            className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[11.5px] font-semibold shadow transition active:scale-[0.99]"
            style={{ background: "var(--accent)", color: "var(--accent-fg)" }}
          >
            <Coffee className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Support this app</span>
          </button>
        </div>

        <div
          className="hidden min-w-0 shrink-0 rounded-2xl border border-line p-3.5 text-[11px] leading-relaxed text-soft shadow-xl backdrop-blur-xl xl:block"
          style={{ background: "var(--bg-panel)" }}
        >
          <p className="mb-2 flex items-center gap-1.5 font-semibold text-fg">
            <Sparkles className="h-3.5 w-3.5" /> Try it
          </p>
          <ul className="space-y-1">
            <li>• Drag the fruit anywhere on screen</li>
            <li>• Drag the corner grip to resize</li>
            <li>• Right-click the fruit for the theme menu</li>
            <li>
              • Press <Kbd>Space</Kbd> to start, <Kbd>R</Kbd> to reset
            </li>
          </ul>
        </div>
      </aside>

      {/* floating widget */}
      <Widget
        timer={timer}
        settings={settings}
        update={update}
        onOpenSettings={() => setPanelOpen(true)}
        onOpenSupport={() => setSupportOpen(true)}
        onQuit={onQuit}
      />

      {/* settings panel */}
      {panelOpen && (
        <div className="slide-in absolute right-0 top-9 z-30 h-[calc(100%-4.5rem)] w-[372px] overflow-hidden rounded-l-2xl border border-line shadow-2xl">
          <SettingsPanel
            settings={settings}
            update={update}
            timer={timer}
            tab={tab}
            onTab={setTab}
            onOpenSupport={() => setSupportOpen(true)}
            onClose={() => setPanelOpen(false)}
          />
        </div>
      )}

      {/* docs overlay */}
      {docsOpen && <Docs onClose={() => setDocsOpen(false)} />}

      {/* support / donate dialog */}
      {supportOpen && <SupportDialog onClose={() => setSupportOpen(false)} />}

      {/* toast */}
      {toast && (
        <div
          className="float-in fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl border border-line px-4 py-2 text-[12px] text-soft shadow-2xl backdrop-blur-xl"
          style={{ background: "var(--bg-panel)" }}
        >
          {toast}
        </div>
      )}

      {/* bottom dock */}
      <div
        className="absolute inset-x-0 bottom-0 z-20 flex h-9 items-center justify-center gap-2 border-t border-line text-[11px] text-dim backdrop-blur-md"
        style={{ background: "var(--w-chrome-bg)" }}
      >
        <Clock className="h-3 w-3" />
        <span>
          Frameless · transparent · always-on-top · {settings.focusMinutes}/{settings.breakMinutes}{" "}
          min focus/break · alarm: {settings.sound}
        </span>
        <span className="ml-2 hidden items-center gap-1 sm:flex">
          <Package className="h-3 w-3" /> electron-builder targets: AppImage · deb · snap · nsis · dmg
        </span>
      </div>
    </div>
  );
}

/* ----------------------------- bits ----------------------------- */

function ModeSwitch({
  settings,
  update,
  compact,
}: {
  settings: Settings;
  update: (p: Partial<Settings>) => void;
  compact?: boolean;
}) {
  const opts = [
    { v: "light" as const, Icon: Sun, label: "Light" },
    { v: "dark" as const, Icon: Moon, label: "Dark" },
    { v: "system" as const, Icon: Monitor, label: "Auto" },
  ];
  return (
    <div className="flex gap-0.5 rounded-lg border border-line bg-card p-0.5">
      {opts.map(({ v, Icon, label }) => {
        const on = settings.mode === v;
        return (
          <button
            key={v}
            onClick={() => update({ mode: v })}
            title={`${label} mode`}
            className={cn(
              "flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition",
              on ? "shadow" : "text-dim hover:text-fg",
            )}
            style={on ? { background: "var(--accent)", color: "var(--accent-fg)" } : undefined}
          >
            <Icon className="h-3 w-3" />
            {!compact && label}
          </button>
        );
      })}
    </div>
  );
}

function LiveClock() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setT(new Date()), 1000 * 20);
    return () => window.clearInterval(id);
  }, []);
  return <span className="tabular-nums">{t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>;
}

function RailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-2 py-1.5">
      <p className="truncate text-[13px] font-semibold tabular-nums leading-tight">{value}</p>
      <p className="text-[9px] uppercase tracking-wider text-white/35">{label}</p>
    </div>
  );
}

function RailButton({
  icon,
  label,
  hint,
  active,
  accent,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  active?: boolean;
  accent?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition",
        accent
          ? "border-transparent font-semibold"
          : active
            ? "border-line2 bg-cardh"
            : "border-line bg-card hover:border-line2 hover:bg-cardh",
      )}
      style={
        accent
          ? { background: "var(--accent)", color: "var(--accent-fg)" }
          : undefined
      }
    >
      <span
        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
        style={{
          background: accent ? "rgba(255,255,255,0.18)" : "var(--bg-chip)",
        }}
      >
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[12px] font-medium text-white/90">{label}</span>
        {hint && (
          <span
            className="block truncate text-[10px]"
            style={{ color: accent ? "rgba(255,255,255,0.75)" : "var(--fg-dim)" }}
          >
            {hint}
          </span>
        )}
      </span>
    </button>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-white/20 bg-black/40 px-1 py-[1px] text-[10px] text-white/70">
      {children}
    </kbd>
  );
}

export { DEFAULT_SETTINGS };
