import { useMemo } from "react";
import type { FruitTheme } from "@/lib/themes";

interface FruitProps {
  theme: FruitTheme;
  /** 0 -> empty, 1 -> full */
  fill: number;
  running?: boolean;
  finished?: boolean;
  className?: string;
  showLabels?: boolean;
  groundShadow?: boolean;
}

export function FruitSvg({
  theme,
  fill,
  running = false,
  finished = false,
  className,
  groundShadow = true,
}: FruitProps) {
  const p = theme.palette;
  const uid = theme.id;
  const [top, bottom] = theme.fillRange;
  const clamped = Math.min(1, Math.max(0, fill));

  /* the surface of the liquid, drawn as a gentle wave */
  const surface = useMemo(() => {
    const y = bottom - clamped * (bottom - top);
    if (clamped <= 0.001) return null;
    if (clamped >= 0.999) return null;
    const amp = 5;
    return (
      `M-20 ${y + amp} ` +
      `C 20 ${y - amp}, 50 ${y + amp * 1.6}, 100 ${y} ` +
      `C 150 ${y - amp * 1.6}, 180 ${y + amp}, 220 ${y - amp} ` +
      `L 220 260 L -20 260 Z`
    );
  }, [clamped, bottom, top]);

  return (
    <svg
      viewBox={theme.viewBox}
      className={className}
      style={{ overflow: "visible" }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`body-${uid}`} x1="18%" y1="4%" x2="82%" y2="100%">
          <stop offset="0%" stopColor={p.from} />
          <stop offset="52%" stopColor={p.via} />
          <stop offset="100%" stopColor={p.to} />
        </linearGradient>
        <linearGradient id={`liquid-${uid}`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={p.liquidTop} />
          <stop offset="100%" stopColor={p.liquidBottom} />
        </linearGradient>
        <radialGradient id={`gloss-${uid}`} cx="30%" cy="20%" r="62%">
          <stop offset="0%" stopColor={p.gloss} />
          <stop offset="70%" stopColor="rgba(255,255,255,0.04)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>
        <radialGradient id={`rim-${uid}`} cx="50%" cy="110%" r="70%">
          <stop offset="0%" stopColor="rgba(0,0,0,0.32)" />
          <stop offset="70%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <clipPath id={`clip-${uid}`}>
          <path d={theme.body} />
        </clipPath>
        <filter id={`blur-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>

      {/* ground shadow */}
      {groundShadow && (
        <ellipse
          cx="100"
          cy={bottom + 8}
          rx={58}
          ry={9}
          fill="rgba(0,0,0,0.32)"
          filter={`url(#blur-${uid})`}
        />
      )}

      {/* body base */}
      <path d={theme.body} fill={`url(#body-${uid})`} />

      {/* draining juice, clipped to the fruit silhouette */}
      <g clipPath={`url(#clip-${uid})`}>
        {surface && (
          <path
            d={surface}
            fill={`url(#liquid-${uid})`}
            opacity={p.liquidOpacity + 0.18}
          />
        )}
        {creases(theme)}
        {theme.seeds && (
          <path
            d={theme.seeds}
            fill="none"
            stroke="rgba(255,255,255,0.26)"
            strokeWidth={5}
            strokeLinecap="round"
          />
        )}
        {theme.dots && (
          <path d={theme.dots} fill="rgba(255,255,255,0.3)" stroke="none" />
        )}
        {/* inner rim shading */}
        <path d={theme.body} fill={`url(#rim-${uid})`} />
      </g>

      {/* gloss + outline */}
      <path d={theme.body} fill={`url(#gloss-${uid})`} />
      <path
        d={theme.body}
        fill="none"
        stroke="rgba(0,0,0,0.2)"
        strokeWidth={2.5}
      />

      {/* crown: stem + leaves */}
      {theme.stem && (
        <path
          d={theme.stem}
          fill={p.stem}
          stroke="rgba(0,0,0,0.18)"
          strokeWidth={1.5}
        />
      )}
      {theme.calyx && (
        <>
          <path
            d={theme.calyx}
            fill={p.leaf}
            stroke={p.leafDark}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <circle cx="100" cy="42" r="6" fill={p.leafDark} />
        </>
      )}
      {theme.leaf && (
        <path
          d={theme.leaf}
          fill={p.leaf}
          stroke={p.leafDark}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      )}
      {theme.leaf2 && (
        <path
          d={theme.leaf2}
          fill="none"
          stroke={p.leafDark}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      )}

      {/* pulse ring while running */}
      {running && (
        <path
          d={theme.body}
          fill="none"
          stroke={p.ring}
          strokeWidth={3}
          opacity="0.5"
          className="fruit-pulse"
        />
      )}
      {finished && (
        <path
          d={theme.body}
          fill="none"
          stroke="#fff"
          strokeWidth={4}
          opacity="0.9"
          className="fruit-flash"
        />
      )}
    </svg>
  );
}

function creases(theme: FruitTheme) {
  if (!theme.creases?.length) return null;
  return (
    <g fill="none" stroke="rgba(0,0,0,0.14)" strokeWidth={4} strokeLinecap="round">
      {theme.creases.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </g>
  );
}
