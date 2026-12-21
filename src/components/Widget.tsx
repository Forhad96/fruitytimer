import { useCallback, useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Settings2,
  Pin,
  PinOff,
  X,
  Lock,
  LockOpen,
  Check,
  Sun,
  Moon,
  SwatchBook,
  Heart,
} from "lucide-react";
import { FruitSvg } from "./FruitSvg";
import { desktop } from "@/lib/desktop";
import { FRUITS, GROUPS, fruitById, type FruitId } from "@/lib/themes";
import type { PomodoroApi } from "@/lib/usePomodoro";
import { clampWidgetWidth, type Settings } from "@/lib/storage";
import { APP_NAME } from "@/lib/app";
import { SOCIALS } from "@/lib/links";
import { SocialIcon } from "@/components/BrandIcons";
import { cn } from "@/utils/cn";

/** Below this we hide the secondary dock buttons and the window chrome. */
const COMPACT = 150;
/** Below this the timer renders without the mode pill. */
const MICRO = 120;

interface WidgetProps {
  timer: PomodoroApi;
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  onOpenSettings: () => void;
  onOpenSupport: () => void;
  onQuit: () => void;
  /** Desktop widget window: the window itself is the widget (0,0). */
  floating?: boolean;
}

export function Widget({
  timer,
  settings,
  update,
  onOpenSettings,
  onOpenSupport,
  onQuit,
  floating,
}: WidgetProps) {
  const theme = fruitById(settings.fruit as FruitId);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  /** width lives in settings so it persists across restarts */
  const width = clampWidgetWidth(settings.widgetWidth ?? 300);
  const setWidth = (w: number) => update({ widgetWidth: clampWidgetWidth(w) });
  const [locked, setLocked] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [hover, setHover] = useState(false);

  const dragRef = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const sizeRef = useRef<{ px: number; startW: number } | null>(null);
  const fruitBox = width * 1.22;
  const compact = width < COMPACT;
  const micro = width < MICRO;
  /** native window is just the fruit (no extra box below it) */
  const winHeight = Math.round(fruitBox + 6);

  /* centre the widget once mounted (browser preview only) */
  useEffect(() => {
    if (floating) {
      setPos({ x: 0, y: 0 });
      return;
    }
    const onResize = () => {
      setPos((p) => ({
        x: Math.min(Math.max(p.x, 12), Math.max(12, window.innerWidth - width - 12)),
        y: Math.min(Math.max(p.y, 12), Math.max(12, window.innerHeight - 200)),
      }));
    };
    setPos({ x: Math.max(24, window.innerWidth / 2 - width / 2), y: Math.max(60, window.innerHeight * 0.2) });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floating]);

  /* ---------------- dragging ---------------- */
  const onDragStart = useCallback(
    (e: React.PointerEvent) => {
      if (locked) return;
      if ((e.target as HTMLElement).closest("[data-no-drag]")) return;

      const target = e.currentTarget as HTMLElement;
      target.setPointerCapture(e.pointerId);

      if (desktop.isDesktop) {
        dragRef.current = { px: 0, py: 0, ox: 0, oy: 0 };
        desktop.dragStart(e.screenX, e.screenY);
        return;
      }
      dragRef.current = { px: e.clientX, py: e.clientY, ox: pos.x, oy: pos.y };
    },
    [locked, pos.x, pos.y],
  );

  const onDragMove = useCallback(
    (e: React.PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;

      if (desktop.isDesktop) {
        desktop.dragMove(e.screenX, e.screenY);
        return;
      }

      const dx = e.clientX - d.px;
      const dy = e.clientY - d.py;
      d.px = e.clientX;
      d.py = e.clientY;
      setPos((p) => ({
        x: p.x + dx,
        y: p.y + dy,
      }));
    },
    [],
  );

  const endDrag = useCallback(() => {
    if (dragRef.current && desktop.isDesktop) desktop.dragEnd();
    dragRef.current = null;
  }, []);

  /* ---------------- resizing ---------------- */
  const onResizeStart = useCallback(
    (e: React.PointerEvent) => {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      sizeRef.current = { px: e.screenX, startW: width };
    },
    [width],
  );

  const onResizeMove = useCallback(
    (e: React.PointerEvent) => {
      const s = sizeRef.current;
      if (!s) return;
      // fine control at small sizes, coarse at large ones
      const gain = s.startW < 160 ? 0.7 : 1.4;
      setWidth(s.startW + (e.screenX - s.px) * gain);
    },
    [setWidth],
  );

  const endResize = useCallback(() => {
    sizeRef.current = null;
    if (desktop.isDesktop) desktop.resizeTo(Math.round(width), winHeight);
  }, [width, winHeight]);

  /* push final size to the native window */
  useEffect(() => {
    if (desktop.isDesktop) desktop.resizeTo(Math.round(width), winHeight);
  }, [width, winHeight]);

  const running = timer.phase === "running";
  const finished = timer.phase === "finished";
  const fill = finished ? 1 : timer.progress;
  const showControls = hover || running || finished;
  const iconSize = compact ? "h-3 w-3" : "h-3.5 w-3.5";

  return (
    <>
      <div
        className="fixed select-none overflow-hidden"
        style={{
          left: floating ? 0 : pos.x,
          top: floating ? 0 : pos.y,
          width,
          opacity: settings.opacity,
          zIndex: 40,
          cursor: locked ? "default" : "grab",
        } as React.CSSProperties}
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY });
        }}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        <div className="relative overflow-hidden" style={{ height: fruitBox }}>
          <FruitSvg
            theme={theme}
            fill={fill}
            running={running}
            finished={finished}
            groundShadow={false}
            className="h-full w-full"
          />

          {/* readout */}
          <div
            className="pointer-events-none absolute left-0 flex w-full -translate-y-1/2 flex-col items-center"
            style={{ top: "52%" }}
          >
            <span
              className="font-semibold leading-none tracking-tight"
              style={{
                fontSize: Math.max(11, width * (micro ? 0.2 : 0.185)),
                color: theme.palette.ink,
                textShadow: "var(--w-readout-shadow)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {timer.display}
            </span>
            {!compact && (
              <span
                className="mt-1.5 rounded-full px-2.5 py-0.5 font-medium uppercase tracking-[0.14em] shadow-sm backdrop-blur-sm"
                style={{
                  fontSize: Math.max(8, width * 0.038),
                  background: "var(--w-pill-bg)",
                  color: theme.palette.ink,
                }}
              >
                {finished ? "Done!" : timer.mode === "focus" ? theme.mode : "Break"}
              </span>
            )}
          </div>

          {/* in-fruit controls — appear on hover / while running */}
          <div
            className={cn(
              "absolute inset-0 transition-opacity duration-200",
              showControls ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {/* top row: lock (left), pin + settings (right) */}
            <div
              className="absolute flex items-center justify-between"
              style={{ top: "28%", left: "19%", right: "15%" }}
            >
              <FruitBtn
                compact={compact}
                title={locked ? "Unlock position" : "Lock position"}
                onClick={() => setLocked((v) => !v)}
              >
                {locked ? (
                  <Lock className={iconSize} />
                ) : (
                  <LockOpen className={iconSize} />
                )}
              </FruitBtn>
              <div className="flex items-center gap-1">
                <FruitBtn
                  compact={compact}
                  title={settings.alwaysOnTop ? "Unpin (always on top)" : "Pin always on top"}
                  onClick={() => {
                    update({ alwaysOnTop: !settings.alwaysOnTop });
                    desktop.setAlwaysOnTop(!settings.alwaysOnTop);
                  }}
                >
                  {settings.alwaysOnTop ? (
                    <Pin className={iconSize} />
                  ) : (
                    <PinOff className={iconSize} />
                  )}
                </FruitBtn>
                <FruitBtn compact={compact} title="Open settings" onClick={onOpenSettings}>
                  <Settings2 className={iconSize} />
                </FruitBtn>
              </div>
            </div>

            {/* play / pause */}
            <div
              className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
              style={{ top: "71%" }}
            >
              <button
                data-no-drag
                onClick={timer.toggle}
                title="Start / Pause (Space)"
                className={cn(
                  "grid place-items-center rounded-full text-white shadow-xl transition hover:scale-105 active:scale-90",
                  compact ? "h-8 w-8" : "h-10 w-10",
                )}
                style={{
                  background: `linear-gradient(140deg, ${theme.palette.via}, ${theme.palette.to})`,
                  border: "1px solid rgba(255,255,255,0.3)",
                }}
              >
                {running ? (
                  <Pause className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
                ) : (
                  <Play
                    className={cn(
                      compact ? "h-3.5 w-3.5" : "h-4 w-4",
                      !compact && "translate-x-[1px]",
                    )}
                  />
                )}
              </button>
            </div>

            {/* secondary row — hidden on tiny sizes (right-click still works) */}
            {!compact && (
              <div
                className="absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5"
                style={{ top: "83%" }}
              >
                <FruitBtn small title="Reset (R)" onClick={timer.reset}>
                  <RotateCcw className="h-3 w-3" />
                </FruitBtn>
                <FruitBtn small title="Skip to next phase" onClick={timer.skip}>
                  <SkipForward className="h-3 w-3" />
                </FruitBtn>
                <FruitBtn small title="Support FruityTimer" onClick={() => onOpenSupport()}>
                  <Heart className="h-3 w-3" />
                </FruitBtn>
                <FruitBtn
                  small
                  title="Themes & presets"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenu({ x: e.clientX, y: e.clientY });
                  }}
                >
                  <SwatchBook className="h-3 w-3" />
                </FruitBtn>
              </div>
            )}
          </div>

          {/* resize handle — inside the fruit edge */}
          {!locked && (
            <div
              data-no-drag
              onPointerDown={onResizeStart}
              onPointerMove={onResizeMove}
              onPointerUp={endResize}
              onPointerCancel={endResize}
              title="Drag to resize"
              className={cn(
                "absolute grid h-6 w-6 cursor-nwse-resize place-items-center rounded-full border shadow-md backdrop-blur-md transition",
                showControls ? "opacity-100" : "opacity-75 hover:opacity-100",
              )}
              style={{
                right: "20%",
                bottom: "14%",
                background: "var(--w-grip-bg)",
                borderColor: "var(--w-grip-line)",
                color: "var(--w-grip-fg)",
              }}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-3 w-3"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path d="M21 15 15 21M21 8 8 21" strokeLinecap="round" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          fruit={settings.fruit}
          mode={settings.mode}
          onFruit={(f) => update({ fruit: f })}
          onMode={(m) => update({ mode: m })}
          timer={timer}
          onClose={() => setMenu(null)}
          onOpenSettings={onOpenSettings}
          onOpenSupport={onOpenSupport}
          onQuit={onQuit}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */

function FruitBtn({
  children,
  onClick,
  title,
  danger,
  compact,
  small,
}: {
  children: React.ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  title: string;
  danger?: boolean;
  compact?: boolean;
  small?: boolean;
}) {
  return (
    <button
      data-no-drag
      title={title}
      onClick={onClick}
      className={cn(
        "grid place-items-center rounded-full border shadow-md backdrop-blur-md transition hover:scale-105 active:scale-90",
        small ? "h-5 w-5" : compact ? "h-6 w-6" : "h-7 w-7",
        danger && "hover:bg-red-500/80 hover:text-white",
      )}
      style={{
        background: "var(--w-chrome-bg)",
        borderColor: "var(--w-chrome-line)",
        color: "var(--w-chrome-fg)",
      }}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */

function ContextMenu({
  x,
  y,
  fruit,
  mode,
  onFruit,
  onMode,
  timer,
  onClose,
  onOpenSettings,
  onOpenSupport,
  onQuit,
}: {
  x: number;
  y: number;
  fruit: FruitId;
  mode: Settings["mode"];
  onFruit: (f: FruitId) => void;
  onMode: (m: Settings["mode"]) => void;
  timer: PomodoroApi;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenSupport: () => void;
  onQuit: () => void;
}) {
  /* close on Escape */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const style: React.CSSProperties = {
    left: Math.max(8, Math.min(x - 141, window.innerWidth - 300)),
    top: Math.max(8, Math.min(y, window.innerHeight - 520)),
  };
  return (
    <>
      <div
        className="fixed inset-0 z-50"
        onPointerDown={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />
      <div
        style={{ ...style, background: "var(--bg-panel)" }}
        className="fixed z-50 max-h-[86dvh] w-[282px] overflow-x-hidden overflow-y-auto rounded-2xl border border-line p-2 text-sm text-fg shadow-2xl backdrop-blur-2xl"
      >
        {/* ---- sticky header: title, mode toggle, DONE ---- */}
        <div className="sticky top-0 z-10 -mx-2 -mt-2 mb-1.5 flex items-center gap-2 border-b border-line bg-panel/95 px-2.5 py-2 backdrop-blur-xl">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-fg">
            <SwatchBook className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            Themes
          </span>
          <span className="text-[10px] text-dim">{FRUITS.length} fruits</span>

          <div className="ml-auto flex items-center gap-1">
            <div className="flex gap-0.5 rounded-lg border border-line bg-card p-0.5">
              {(["light", "dark"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => onMode(m)}
                  title={`${m} mode`}
                  className={cn(
                    "grid h-5 w-5 place-items-center rounded-md transition",
                    mode === m ? "shadow" : "text-dim hover:bg-cardh hover:text-fg",
                  )}
                  style={
                    mode === m
                      ? { background: "var(--accent)", color: "var(--accent-fg)" }
                      : undefined
                  }
                >
                  {m === "light" ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                </button>
              ))}
            </div>
            <button
              onClick={onClose}
              title="Close (Esc)"
              className="grid h-6 w-6 place-items-center rounded-lg text-dim transition hover:bg-cardh hover:text-fg"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {GROUPS.map((g) => (
          <div key={g.id} className="mb-1.5">
            <p className="px-1.5 pb-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-dim">
              {g.emoji} {g.label}
            </p>
            <div className="grid grid-cols-5 gap-1 px-0.5">
              {FRUITS.filter((f) => f.group === g.id).map((f) => (
                <button
                  key={f.id}
                  title={`${f.name} — ${f.blurb}`}
                  onClick={() => onFruit(f.id)}
                  className={cn(
                    "grid h-9 place-items-center rounded-lg border text-base transition hover:scale-105",
                    fruit === f.id ? "border-white/80 shadow-md" : "border-black/10",
                  )}
                  style={{ background: f.palette.chip }}
                >
                  {fruit === f.id ? (
                    <Check
                      className="h-3.5 w-3.5 drop-shadow"
                      style={{ color: f.palette.ink }}
                      strokeWidth={3.5}
                    />
                  ) : (
                    <span className="drop-shadow">{f.emoji}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}

        <Divider />

        <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">
          Timer
        </p>
        <div className="grid grid-cols-4 gap-1 px-0.5 pb-1.5">
          {[5, 10, 25, 45].map((m) => (
            <button
              key={m}
              onClick={() => timer.setMinutes(m, "focus")}
              className="rounded-lg bg-card py-1.5 text-xs font-medium text-soft transition hover:bg-cardh hover:text-fg"
            >
              {m}m
            </button>
          ))}
        </div>

        <Divider />

        <MenuItem onClick={timer.toggle}>
          {timer.phase === "running" ? "⏸ Pause timer" : "▶ Start timer"}
        </MenuItem>
        <MenuItem onClick={timer.reset}>↺ Reset</MenuItem>
        <MenuItem onClick={timer.skip}>⏭ Skip phase</MenuItem>
        <MenuItem onClick={onOpenSettings}>🎨 Theme gallery & settings…</MenuItem>
        <MenuItem onClick={onOpenSupport}>☕ Support FruityTimer…</MenuItem>

        <Divider />
        <p className="px-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">
          Connect
        </p>
        <div className="grid min-w-0 grid-cols-3 gap-1 px-0.5">
          {SOCIALS.map((soc) => (
            <button
              key={soc.id}
              onClick={() => {
                if (desktop.isDesktop) desktop.openExternal(soc.url);
                else window.open(soc.url, "_blank", "noopener,noreferrer");
              }}
              title={`${soc.label} — ${soc.handle}`}
              className="flex min-w-0 flex-col items-center gap-1 overflow-hidden rounded-lg border border-line bg-card px-1 py-2 text-soft transition hover:border-line2 hover:text-fg"
            >
              <SocialIcon id={soc.id} size={15} />
              <span className="w-full truncate text-center text-[9px] font-medium">
                {soc.label}
              </span>
            </button>
          ))}
        </div>

        <Divider />
        <MenuItem onClick={onQuit} danger>
          ✕ Quit {APP_NAME}
        </MenuItem>

        {/* ---- footer: explicit close affordance ---- */}
        <div className="mt-1.5 flex items-center gap-1.5 border-t border-line pt-1.5">
          <span className="text-[10px] text-dim">Esc</span>
          <button
            onClick={onClose}
            className="flex-1 rounded-lg py-1.5 text-[11.5px] font-semibold text-white shadow transition active:scale-[0.98]"
            style={{ background: "var(--accent)" }}
          >
            Done
          </button>
        </div>
      </div>
    </>
  );
}

function MenuItem({
  children,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-[13px] text-soft transition hover:bg-cardh hover:text-fg",
        danger && "text-red-400 hover:bg-red-500/20 hover:text-red-300",
      )}
    >
      {children}
    </button>
  );
}

const Divider = () => <div className="my-1 h-px bg-line" />;

