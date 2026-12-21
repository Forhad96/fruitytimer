import { useMemo, useState } from "react";
import {
  Check,
  Search,
  Moon,
  Sun,
  Monitor,
  Sparkles,
  PaintBucket,
  Scaling,
  Minus,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import { FruitSvg } from "./FruitSvg";
import { FRUITS, GROUPS, fruitById, type FruitId, type GroupId } from "@/lib/themes";
import type { ModePref, Settings } from "@/lib/storage";
import { desktop } from "@/lib/desktop";
import { cn } from "@/utils/cn";

interface Props {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
}

type Filter = GroupId | "all";

const SIZE_PRESETS: { label: string; w: number }[] = [
  { label: "Tiny", w: 96 },
  { label: "Small", w: 150 },
  { label: "Med", w: 240 },
  { label: "Large", w: 340 },
  { label: "Max", w: 480 },
];

export function ThemeTab({ settings, update }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return FRUITS.filter((f) => {
      const inGroup = filter === "all" || f.group === filter;
      const inQuery =
        !needle ||
        f.name.toLowerCase().includes(needle) ||
        f.blurb.toLowerCase().includes(needle) ||
        f.mode.toLowerCase().includes(needle);
      return inGroup && inQuery;
    });
  }, [filter, q]);

  const counts = useMemo(() => {
    const map = new Map<GroupId, number>();
    FRUITS.forEach((f) => map.set(f.group, (map.get(f.group) ?? 0) + 1));
    return map;
  }, []);

  const active = fruitById(settings.fruit);

  return (
    <div className="space-y-4">
      {/* ---------------- colour scheme ---------------- */}
      <section className="space-y-2">
        <Head
          icon={<SunMoon className="h-3.5 w-3.5" />}
          title="Colour scheme"
          hint="Applies to the widget, panels and menus"
        />
        <Segmented<ModePref>
          value={settings.mode}
          onChange={(v) => update({ mode: v })}
          options={[
            { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
            { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
            { value: "system", label: "Auto", icon: <Monitor className="h-3.5 w-3.5" /> },
          ]}
        />
        <p className="px-1 text-[10.5px] leading-relaxed text-dim">
          <b className="text-soft">Auto</b> follows your OS setting and switches live — handy if you
          want the widget to melt into the desktop by day and glow at night.
        </p>
      </section>

      <section className="space-y-2">
        <Head
          icon={<Scaling className="h-3.5 w-3.5" />}
          title="Widget size"
          hint="Drag the corner grip, or set it exactly here"
        />
        <div className="rounded-xl border border-line bg-card px-3 py-2.5">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="text-soft">Width</span>
            <span className="tabular-nums text-dim">{settings.widgetWidth} px</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-dim">S</span>
            <input
              type="range"
              min={88}
              max={520}
              step={2}
              value={settings.widgetWidth}
              onChange={(e) => update({ widgetWidth: Number(e.target.value) })}
              className="range flex-1"
            />
            <span className="text-[10px] text-dim">L</span>
          </div>
          <div className="mt-2.5 grid grid-cols-5 gap-1.5">
            {SIZE_PRESETS.map((p) => {
              const on = Math.abs(settings.widgetWidth - p.w) <= 4;
              return (
                <button
                  key={p.label}
                  onClick={() => update({ widgetWidth: p.w })}
                  className={cn(
                    "rounded-lg border py-1 text-[10px] font-medium transition",
                    on ? "shadow" : "border-line bg-chip text-soft hover:bg-cardh",
                  )}
                  style={on ? { background: "var(--accent)", color: "var(--accent-fg)" } : undefined}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              onClick={() => update({ widgetWidth: settings.widgetWidth - 10 })}
              className="grid h-6 w-6 place-items-center rounded-lg bg-chip text-soft transition hover:bg-cardh"
              title="Smaller"
            >
              <Minus className="h-3 w-3" />
            </button>
            <button
              onClick={() => update({ widgetWidth: settings.widgetWidth + 10 })}
              className="grid h-6 w-6 place-items-center rounded-lg bg-chip text-soft transition hover:bg-cardh"
              title="Bigger"
            >
              <Plus className="h-3 w-3" />
            </button>
            <span className="text-[10px] leading-tight text-dim">
              88 – 520 px. Nudge by 10 px, or drag the fruit's corner grip.
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-2">
        <Head
          icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
          title="Display"
          hint="How the floating fruit behaves"
        />
        <div className="rounded-xl border border-line bg-card px-3 py-2">
          <div className="mb-1 flex items-center justify-between text-[11px] text-soft">
            <span>Opacity</span>
            <span className="tabular-nums">{Math.round(settings.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.35}
            max={1}
            step={0.05}
            value={settings.opacity}
            onChange={(e) => update({ opacity: Number(e.target.value) })}
            className="range w-full"
          />
        </div>
        <Toggle
          label="Always on top"
          hint="Keep the fruit floating above every window"
          checked={settings.alwaysOnTop}
          onChange={(v) => {
            update({ alwaysOnTop: v });
            desktop.setAlwaysOnTop(v);
          }}
        />
        <Toggle
          label="Show seconds"
          hint="Off shows a calm minute-only readout"
          checked={settings.showSeconds}
          onChange={(v) => update({ showSeconds: v })}
        />
      </section>

      <section className="space-y-2">
        <Head
          icon={<PaintBucket className="h-3.5 w-3.5" />}
          title="Accent tint"
          hint="Colour the UI with the fruit"
        />
        <Toggle
          label="Tint interface with fruit colour"
          hint="Sliders, highlights and panel glow pick up the fruit's gradient"
          checked={settings.tintUi}
          onChange={(v) => update({ tintUi: v })}
        />
      </section>

      {/* ---------------- gallery ---------------- */}
      <section className="space-y-2">
        <Head
          icon={<Sparkles className="h-3.5 w-3.5" />}
          title={`Theme gallery · ${FRUITS.length} fruits`}
          hint="Click to apply instantly"
        />

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search fruits…"
            className="w-full rounded-xl border border-line bg-card py-2 pl-8 pr-3 text-[12.5px] outline-none placeholder:text-dim focus:border-line2"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Chip active={filter === "all"} onClick={() => setFilter("all")}>
            All <span className="opacity-50">{FRUITS.length}</span>
          </Chip>
          {GROUPS.map((g) => (
            <Chip key={g.id} active={filter === g.id} onClick={() => setFilter(g.id)}>
              <span className="mr-0.5">{g.emoji}</span>
              {g.label} <span className="opacity-50">{counts.get(g.id) ?? 0}</span>
            </Chip>
          ))}
        </div>

        {list.length === 0 ? (
          <p className="rounded-xl border border-line bg-card px-3 py-6 text-center text-[12px] text-dim">
            No fruit matches “{q}”.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {list.map((f) => {
              const selected = settings.fruit === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => update({ fruit: f.id as FruitId })}
                  title={f.blurb}
                  className={cn(
                    "group relative flex flex-col items-center overflow-hidden rounded-2xl border p-2 pb-2.5 transition",
                    selected
                      ? "border-line2 shadow-lg"
                      : "border-line hover:-translate-y-0.5 hover:border-line2",
                  )}
                  style={{ background: f.palette.chip }}
                >
                  {selected && (
                    <span className="absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-black/45 backdrop-blur-sm">
                      <Check className="h-2.5 w-2.5 text-white" strokeWidth={3.5} />
                    </span>
                  )}
                  <FruitSvg
                    theme={f}
                    fill={selected ? 0.62 : 0.34}
                    className="h-[62px] w-full drop-shadow-md transition-transform duration-300 group-hover:scale-110"
                  />
                  <span
                    className="mt-0.5 text-[10.5px] font-semibold leading-tight drop-shadow"
                    style={{ color: f.palette.ink }}
                  >
                    {f.name}
                  </span>
                  <span className="text-[8.5px] uppercase tracking-wider opacity-80 drop-shadow" style={{ color: f.palette.ink }}>
                    {f.mode}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------------- selected detail ---------------- */}
      <section className="overflow-hidden rounded-2xl border border-line bg-card">
        <div
          className="flex items-center gap-3 p-3"
          style={{ background: active.palette.chip }}
        >
          <FruitSvg theme={active} fill={0.7} className="h-14 w-12 shrink-0 drop-shadow-lg" />
          <div className="min-w-0 drop-shadow" style={{ color: active.palette.ink }}>
            <p className="flex items-center gap-1.5 text-[13px] font-semibold leading-tight">
              {active.emoji} {active.name}
            </p>
            <p className="text-[10px] uppercase tracking-wider opacity-80">
              focus label · “{active.mode}”
            </p>
          </div>
        </div>
        <div className="space-y-2.5 p-3">
          <p className="text-[11.5px] leading-relaxed text-soft">{active.blurb}</p>
          <div className="flex items-center gap-1.5">
            {[active.palette.from, active.palette.via, active.palette.to, active.palette.liquidBottom, active.palette.leaf].map(
              (c, i) => (
                <span
                  key={i}
                  title={c}
                  className="h-5 w-5 rounded-md border border-line"
                  style={{ background: c }}
                />
              ),
            )}
            <code className="ml-1 text-[10px] text-dim">{active.palette.via}</code>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ----------------------------- bits ----------------------------- */

function SunMoon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3 4.9 4.9M19.1 19.1l-1.4-1.4M17.7 6.3l1.4-1.4M4.9 19.1l1.4-1.4" strokeLinecap="round" />
      <path d="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" />
    </svg>
  );
}

function Head({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center gap-2 px-0.5">
      <span className="grid h-6 w-6 place-items-center rounded-lg bg-chip text-soft">{icon}</span>
      <span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-soft">
          {title}
        </span>
        {hint && <span className="block text-[10px] text-dim">{hint}</span>}
      </span>
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: React.ReactNode }[];
}) {
  return (
    <div className="flex gap-1 rounded-xl border border-line bg-card p-1">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium transition",
              on ? "shadow" : "text-soft hover:bg-cardh",
            )}
            style={on ? { background: "var(--accent)", color: "var(--accent-fg)" } : undefined}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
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

function Chip({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
        active ? "border-transparent shadow" : "border-line bg-card text-soft hover:bg-cardh",
      )}
      style={active ? { background: "var(--accent)", color: "var(--accent-fg)" } : undefined}
    >
      {children}
    </button>
  );
}
