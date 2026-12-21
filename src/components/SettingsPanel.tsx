import { useRef, useState } from "react";
import {
  Volume2,
  VolumeX,
  Upload,
  Play,
  Bell,
  Clock,
  BarChart3,
  Trash2,
  X,
  Palette,
  Sun,
  Moon,
  Monitor,
  Heart,
  Coffee,
  Smartphone,
  ExternalLink,
} from "lucide-react";
import { SOUNDS, alarm } from "@/lib/audio";
import { desktop, notify } from "@/lib/desktop";
import { APP_NAME } from "@/lib/app";
import { SOCIALS, SUPPORT_OPTIONS } from "@/lib/links";
import { SocialIcon } from "@/components/BrandIcons";
import { PRESETS, fruitById } from "@/lib/themes";
import { focusMinutesToday, type SessionRecord, type Settings, type ModePref } from "@/lib/storage";
import type { PomodoroApi } from "@/lib/usePomodoro";
import { ThemeTab } from "./ThemeTab";
import { cn } from "@/utils/cn";

export type Tab = "theme" | "timer" | "sound" | "stats" | "about";

interface Props {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  timer: PomodoroApi;
  tab: Tab;
  onTab: (t: Tab) => void;
  onClose: () => void;
  onOpenSupport: () => void;
}

export function SettingsPanel({ settings, update, timer, tab, onTab, onClose, onOpenSupport }: Props) {
  const setTab = onTab;
  const fileRef = useRef<HTMLInputElement>(null);
  const [customName, setCustomName] = useState<string | null>(null);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    alarm.setCustomUrl(URL.createObjectURL(file));
    setCustomName(file.name);
    update({ sound: "custom" });
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "theme", label: "Theme", icon: <Palette className="h-3.5 w-3.5" /> },
    { id: "timer", label: "Timer", icon: <Clock className="h-3.5 w-3.5" /> },
    { id: "sound", label: "Alarm", icon: <Bell className="h-3.5 w-3.5" /> },
    { id: "stats", label: "Stats", icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: "about", label: "About", icon: <Heart className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside
      className={cn(
        "flex h-full w-full min-w-0 flex-col overflow-hidden border-l border-line text-fg backdrop-blur-2xl",
        settings.tintUi && "accent-wash",
      )}
      style={{ background: "var(--bg-panel)" }}
    >
      <header className="flex items-center justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">Settings</h2>
          <p className="text-[11px] text-dim">
            {desktop.isDesktop ? `Electron · ${desktop.platform}` : "Browser preview · Electron parity"}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {/* quick mode switch */}
          <QuickMode settings={settings} update={update} />
          <button
            onClick={onClose}
            className="grid h-7 w-7 place-items-center rounded-lg text-dim transition hover:bg-cardh hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <nav className="flex gap-1 overflow-x-auto border-b border-line px-2 py-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-[11px] font-medium transition",
              tab === t.id ? "text-white shadow" : "text-dim hover:bg-cardh hover:text-soft",
            )}
            style={tab === t.id ? { background: "var(--accent)", color: "var(--accent-fg)" } : undefined}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {tab === "theme" && <ThemeTab settings={settings} update={update} />}

        {tab === "timer" && (
          <>
            <Section title="Focus presets">
              <div className="grid grid-cols-4 gap-2">
                {PRESETS.map((p) => {
                  const on =
                    p.kind === "focus"
                      ? settings.focusMinutes === p.minutes
                      : settings.breakMinutes === p.minutes;
                  return (
                    <button
                      key={p.label + p.minutes}
                      onClick={() => {
                        if (p.kind === "focus") update({ focusMinutes: p.minutes });
                        else update({ breakMinutes: p.minutes });
                        timer.setMinutes(p.minutes, p.kind);
                      }}
                      className={cn(
                        "rounded-xl border px-1 py-2 text-center transition",
                        on ? "border-line2 bg-cardh" : "border-line bg-card hover:border-line2",
                      )}
                    >
                      <span className="block text-sm font-semibold tabular-nums">{p.minutes}m</span>
                      <span className="block text-[9px] uppercase tracking-wider text-dim">
                        {p.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Section>

            <Section title="Custom length">
              <NumberField
                label="Focus minutes"
                value={settings.focusMinutes}
                min={1}
                max={180}
                onChange={(v) => update({ focusMinutes: v })}
              />
              <NumberField
                label="Break minutes"
                value={settings.breakMinutes}
                min={1}
                max={60}
                onChange={(v) => update({ breakMinutes: v })}
              />
              <input
                type="range"
                min={1}
                max={90}
                value={settings.focusMinutes}
                onChange={(e) => update({ focusMinutes: Number(e.target.value) })}
                className="range w-full"
              />
            </Section>

            <Section title="Automation">
              <Toggle
                label="Auto-start breaks"
                checked={settings.autoStartBreaks}
                onChange={(v) => update({ autoStartBreaks: v })}
              />
              <Toggle
                label="Auto-start next focus"
                checked={settings.autoStartFocus}
                onChange={(v) => update({ autoStartFocus: v })}
              />
            </Section>

            <Section title="Current task">
              <input
                value={settings.task}
                onChange={(e) => update({ task: e.target.value })}
                placeholder="e.g. Write chapter 3"
                className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-line2"
              />
            </Section>
          </>
        )}

        {tab === "sound" && (
          <>
            <Section title="Alarm sound">
              <div className="space-y-1.5">
                {SOUNDS.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2 transition",
                      settings.sound === s.id
                        ? "border-line2 bg-cardh"
                        : "border-line bg-card hover:border-line2",
                    )}
                  >
                    <button className="flex-1 text-left" onClick={() => update({ sound: s.id })}>
                      <span className="block text-[13px] font-medium">{s.name}</span>
                      <span className="block text-[10px] text-dim">{s.hint}</span>
                    </button>
                    {s.id === "custom" && (
                      <button
                        onClick={() => fileRef.current?.click()}
                        title="Choose an audio file"
                        className="grid h-7 w-7 place-items-center rounded-lg bg-chip transition hover:bg-cardh"
                      >
                        <Upload className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => alarm.preview(s.id, settings.volume)}
                      title="Preview"
                      className="grid h-7 w-7 place-items-center rounded-lg bg-chip transition hover:bg-cardh"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
                onChange={onFile}
                className="hidden"
              />
              {customName && (
                <p className="mt-2 truncate text-[11px] text-emerald-400/90">Loaded: {customName}</p>
              )}
            </Section>

            <Section title="Volume">
              <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2">
                <button onClick={() => update({ volume: settings.volume > 0 ? 0 : 0.7 })}>
                  {settings.volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-dim" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-soft" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={settings.volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    update({ volume: v });
                    alarm.setVolume(v);
                  }}
                  className="range flex-1"
                />
                <span className="w-8 text-right text-[11px] tabular-nums text-dim">
                  {Math.round(settings.volume * 100)}
                </span>
              </div>
              <Slider
                label="Repeat alarm"
                value={settings.alarmRepeat}
                min={1}
                max={5}
                step={1}
                display={`${settings.alarmRepeat}×`}
                onChange={(v) => {
                  update({ alarmRepeat: v });
                  alarm.repeat = v;
                }}
              />
            </Section>

            <Section title="System">
              <Toggle
                label="Desktop notifications"
                hint="Native OS toast when a phase ends"
                checked={settings.notifications}
                onChange={(v) => {
                  update({ notifications: v });
                  if (v)
                    void notify(
                      "🔔 Notifications enabled",
                      `${APP_NAME} will nudge you when a phase ends.`,
                    );
                }}
              />
            </Section>
          </>
        )}

        {tab === "about" && (
          <AboutTab settings={settings} onOpenSupport={onOpenSupport} />
        )}

        {tab === "stats" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Focus today" value={`${focusMinutesToday(timer.history)}m`} />
              <Stat label="Sessions" value={String(timer.history.filter((h) => h.kind === "focus").length)} />
            </div>
            <Section title="Recent sessions">
              {timer.history.length === 0 ? (
                <p className="text-[11px] text-dim">
                  No sessions yet — hit play and finish a focus round.
                </p>
              ) : (
                <ul className="space-y-1">
                  {[...timer.history].reverse().slice(0, 12).map((h) => (
                    <SessionRow key={h.id} rec={h} />
                  ))}
                </ul>
              )}
              {timer.history.length > 0 && (
                <button
                  onClick={timer.clearHistory}
                  className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] text-red-400 transition hover:bg-red-500/15"
                >
                  <Trash2 className="h-3 w-3" /> Clear history
                </button>
              )}
            </Section>
          </>
        )}
      </div>
    </aside>
  );
}

/* ----------------------------- bits ----------------------------- */

function AboutTab({
  settings,
  onOpenSupport,
}: {
  settings: Settings;
  onOpenSupport: () => void;
}) {
  const open = (url: string) => {
    if (desktop.isDesktop) desktop.openExternal(url);
    else window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <>
      <section className="overflow-hidden rounded-2xl border border-line" style={{ background: "var(--bg-card)" }}>
        <div
          className="flex items-center gap-3 p-3"
          style={{ background: fruitById(settings.fruit).palette.chip }}
        >
          <span className="text-2xl drop-shadow">{fruitById(settings.fruit).emoji}</span>
          <span style={{ color: fruitById(settings.fruit).palette.ink }}>
            <span className="block text-[14px] font-bold leading-tight drop-shadow">{APP_NAME}</span>
            <span className="block text-[10px] uppercase tracking-wider opacity-85">
              version {desktop.version} · MIT
            </span>
          </span>
        </div>
        <p className="p-3 text-[11.5px] leading-relaxed text-soft">
          A frameless, transparent, always-on-top focus timer. Built with Electron, React, Vite and
          Tailwind CSS. Free and open source.
        </p>
      </section>

      <Section title="Support development">
        {SUPPORT_OPTIONS.map((o) => {
          const isBd = o.label === "SupportKori";
          return (
            <button
              key={o.label}
              onClick={() => open(o.url)}
              className="flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl border border-line px-3 py-2.5 text-left transition hover:border-line2"
              style={{ background: "var(--bg-card)" }}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg shadow"
                style={{
                  background: isBd
                    ? "linear-gradient(140deg,#00a651,#00694e)"
                    : "linear-gradient(140deg,#ffdd00,#ff8a00)",
                  color: isBd ? "#fff" : "#3b2f04",
                }}
              >
                {isBd ? <Smartphone className="h-4 w-4" /> : <Coffee className="h-4 w-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-[13px] font-semibold">{o.label}</span>
                  <span className="rounded-full bg-chip px-1.5 py-px text-[9px] text-soft">
                    {o.regions}
                  </span>
                </span>
                <span className="block truncate text-[10px] text-dim">{o.note}</span>
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-dim" />
            </button>
          );
        })}
        <button
          onClick={onOpenSupport}
          className="w-full rounded-xl py-2 text-[12px] font-semibold shadow transition active:scale-[0.99]"
          style={{ background: "var(--accent)", color: "var(--accent-fg)" }}
        >
          More ways to support
        </button>
      </Section>

      <Section title="Find me online">
        {SOCIALS.map((soc) => (
          <button
            key={soc.id}
            onClick={() => open(soc.url)}
            className="flex w-full min-w-0 items-center gap-2.5 overflow-hidden rounded-xl border border-line px-3 py-2 text-left transition hover:border-line2"
            style={{ background: "var(--bg-card)" }}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-chip text-soft">
              <SocialIcon id={soc.id} size={16} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-medium">{soc.label}</span>
              <span className="block truncate text-[10px] text-dim">{soc.handle}</span>
            </span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-dim" />
          </button>
        ))}
      </Section>
    </>
  );
}

function QuickMode({
  settings,
  update,
}: {
  settings: Settings;
  update: (p: Partial<Settings>) => void;
}) {
  const next: ModePref =
    settings.mode === "dark" ? "light" : settings.mode === "light" ? "system" : "dark";
  const Icon = settings.mode === "dark" ? Moon : settings.mode === "light" ? Sun : Monitor;
  return (
    <button
      onClick={() => update({ mode: next })}
      title={`Theme: ${settings.mode} → ${next}`}
      className="grid h-7 w-7 place-items-center rounded-lg bg-card text-soft transition hover:bg-cardh hover:text-fg"
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="px-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-dim">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-card px-3 py-2 text-left transition hover:border-line2"
    >
      <span>
        <span className="block text-[13px] font-medium">{label}</span>
        {hint && <span className="block text-[10px] leading-snug text-dim">{hint}</span>}
      </span>
      <span
        className={cn("relative h-5 w-9 shrink-0 rounded-full transition", !checked && "bg-cardh")}
        style={checked ? { background: "var(--accent)" } : undefined}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all",
            checked ? "left-[18px]" : "left-0.5",
          )}
        />
      </span>
    </button>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="rounded-xl border border-line bg-card px-3 py-2">
      <div className="mb-1 flex items-center justify-between text-[11px] text-soft">
        <span>{label}</span>
        <span className="tabular-nums">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range w-full"
      />
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-xl border border-line bg-card px-3 py-2">
      <span className="text-[13px]">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (!Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
        className="w-16 rounded-lg bg-chip px-2 py-1 text-right text-sm tabular-nums outline-none focus:ring-1 focus:ring-line2"
      />
    </label>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-3">
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-dim">{label}</p>
    </div>
  );
}

function SessionRow({ rec }: { rec: SessionRecord }) {
  const time = new Date(rec.endedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return (
    <li className="flex items-center justify-between rounded-lg bg-card px-2.5 py-1.5 text-[11px]">
      <span className="flex items-center gap-2">
        <span>{rec.kind === "focus" ? "🍅" : "☕"}</span>
        <span className="max-w-[150px] truncate text-soft">{rec.task}</span>
      </span>
      <span className="flex items-center gap-2 text-dim">
        <span className="tabular-nums">{rec.minutes}m</span>
        <span className="tabular-nums">{time}</span>
      </span>
    </li>
  );
}
