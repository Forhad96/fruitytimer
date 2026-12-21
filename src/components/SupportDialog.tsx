import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, X, Heart } from "lucide-react";
import {
  SUPPORT_OPTIONS,
  SOCIALS,
  isPlaceholder,
  type SocialId,
} from "@/lib/links";
import {
  CoffeeIcon,
  FacebookIcon,
  GithubIcon,
  LinkedinIcon,
  MobileWalletIcon,
  SocialIcon,
} from "./BrandIcons";
import { desktop } from "@/lib/desktop";
import { cn } from "@/utils/cn";

const CTA_ICONS = {
  coffee: CoffeeIcon,
  supportkori: MobileWalletIcon,
} as const;

/**
 * Heuristic: a bit crude, but catches the common case so Bangladeshi visitors
 * see their local gateway first. Users can always pick the other option.
 */
function guessBangladesh() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Dhaka";
  } catch {
    return false;
  }
}

export function SupportDialog({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [bdFirst, setBdFirst] = useState(false);

  useEffect(() => setBdFirst(guessBangladesh()), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const open = (url: string) => {
    if (desktop.isDesktop) desktop.openExternal(url);
    else window.open(url, "_blank", "noopener,noreferrer");
  };

  const copy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.setTimeout(() => setCopied((c) => (c === id ? null : c)), 1400);
    } catch {
      /* clipboard blocked */
    }
  };

  /* Bangladesh users get their local gateway first */
  const options = bdFirst
    ? [SUPPORT_OPTIONS[1], SUPPORT_OPTIONS[0]]
    : [...SUPPORT_OPTIONS];

  const socialIcons: Record<SocialId, React.ReactNode> = {
    github: <GithubIcon size={18} />,
    linkedin: <LinkedinIcon size={18} />,
    facebook: <FacebookIcon size={18} />,
  };

  return (
    <>
      <div className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm" onPointerDown={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Support FruityTimer"
        className="float-in fixed left-1/2 top-1/2 z-[71] w-[min(440px,92vw)] max-h-[88vh] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-line p-5 shadow-2xl backdrop-blur-2xl"
        style={{ background: "var(--panel-solid)" }}
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
              <Heart className="h-4 w-4 fill-current" style={{ color: "var(--accent)" }} />
              Support FruityTimer
            </h2>
            <p className="mt-0.5 text-[12px] leading-relaxed text-soft">
              FruityTimer is free and open source. If it helps you focus, a small donation keeps
              development going. 🍓
            </p>
          </div>
          <button
            onClick={onClose}
            title="Close (Esc)"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-dim transition hover:bg-cardh hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* donate options */}
        <div className="mt-4 space-y-2.5">
          {options.map((o) => {
            const key = o.label === "SupportKori" ? "supportkori" : "coffee";
            const Icon = CTA_ICONS[key as keyof typeof CTA_ICONS];
            const isBd = key === "supportkori";
            const recommended = bdFirst ? isBd : !isBd;
            return (
              <button
                key={key}
                onClick={() => open(o.url)}
                className={cn(
                  "group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition hover:-translate-y-0.5",
                  recommended ? "border-line2" : "border-line hover:border-line2",
                )}
                style={{ background: "var(--bg-card)" }}
              >
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white shadow"
                  style={{
                    background: isBd
                      ? "linear-gradient(140deg,#00a651,#00694e)"
                      : "linear-gradient(140deg,#ffdd00,#ff8a00)",
                    color: isBd ? "#fff" : "#3b2f04",
                  }}
                >
                  <Icon size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-[13.5px] font-semibold text-fg">{o.label}</span>
                    <span className="rounded-full bg-chip px-1.5 py-px text-[9.5px] font-medium text-soft">
                      {o.regions}
                    </span>
                    {recommended && (
                      <span
                        className="rounded-full px-1.5 py-px text-[9.5px] font-semibold"
                        style={{ background: "var(--accent)", color: "var(--accent-fg)" }}
                      >
                        for you
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-dim">{o.note}</span>
                </span>
                <ExternalLink
                  size={15}
                  className="shrink-0 text-dim transition group-hover:text-fg"
                />
              </button>
            );
          })}
        </div>

        <p className="mt-2.5 px-0.5 text-[10.5px] leading-relaxed text-dim">
          Not sure which? If your card is issued outside Bangladesh use <b>Buy Me a Coffee</b>;
          inside Bangladesh <b>SupportKori</b> accepts bKash, Nagad and Rocket without a foreign
          card.
        </p>

        {/* socials */}
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-dim">
            Find me here
          </h3>
          <div className="mt-2 space-y-1.5">
            {SOCIALS.map((s) => (
              <div
                key={s.id}
                className="flex min-w-0 items-center gap-2.5 overflow-hidden rounded-xl border border-line px-2.5 py-2"
                style={{ background: "var(--bg-card)" }}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-chip text-soft">
                  {socialIcons[s.id as SocialId] ?? <SocialIcon id={s.id} size={18} />}
                </span>
                <button className="min-w-0 flex-1 text-left" onClick={() => open(s.url)}>
                  <span className="block truncate text-[12.5px] font-medium text-fg">
                    {s.label}
                  </span>
                  <span className="block truncate text-[10.5px] text-dim">{s.blurb}</span>
                </button>
                <button
                  onClick={() => copy(s.url, s.id)}
                  title="Copy link"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-chip text-dim transition hover:bg-cardh hover:text-fg"
                >
                  {copied === s.id ? (
                    <Check size={13} className="text-emerald-500" />
                  ) : (
                    <Copy size={13} />
                  )}
                </button>
                <button
                  onClick={() => open(s.url)}
                  title={`Open ${s.label}`}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-chip text-dim transition hover:bg-cardh hover:text-fg"
                >
                  <ExternalLink size={13} />
                </button>
              </div>
            ))}
          </div>

          {SOCIALS.some((s) => isPlaceholder(s.url)) && (
            <p className="mt-2 min-w-0 break-words rounded-lg border border-dashed border-line px-2.5 py-1.5 text-[10px] leading-relaxed text-dim">
              <b className="text-soft">Note for you:</b> these still point at placeholders. Edit{" "}
              <code className="rounded bg-chip px-1 text-soft">SOCIALS</code> in{" "}
              <code className="rounded bg-chip px-1 text-soft">src/lib/links.ts</code> and{" "}
              <code className="rounded bg-chip px-1 text-soft">BUY_ME_A_COFFEE_URL</code> to add your
              real profiles.
            </p>
          )}
        </div>

        <button
          onClick={onClose}
          className="mt-4 w-full rounded-xl py-2 text-[12.5px] font-semibold shadow transition active:scale-[0.99]"
          style={{ background: "var(--accent)", color: "var(--accent-fg)" }}
        >
          Done
        </button>
      </div>
    </>
  );
}
