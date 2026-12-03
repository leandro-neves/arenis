import { SURFACE_COLORS } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Tennis ball logo — circle with the characteristic seam */
export function TennisBall({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="ballGrad" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#d9f99d" />
          <stop offset="55%" stopColor="#bef264" />
          <stop offset="100%" stopColor="#84cc16" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="url(#ballGrad)" />
      <path
        d="M6 10 C 16 16, 16 32, 6 38"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M42 10 C 32 16, 32 32, 42 38"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.92"
      />
    </svg>
  );
}

/** Brand lockup */
export function Brand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span className="grid size-9 place-items-center rounded-[14px] bg-primary/10 border border-primary/15 shadow-inner">
        <TennisBall className="size-6" />
      </span>
      {!compact && (
        <span className="onui-title text-xl tracking-tight text-foreground">
          quadra<span className="text-primary">.</span>
        </span>
      )}
    </span>
  );
}

/** Top-view tennis court illustration, tinted by surface */
export function CourtVisual({
  surface,
  className,
  showNet = true,
}: {
  surface: string;
  className?: string;
  showNet?: boolean;
}) {
  const key = (surface || "").toLowerCase();
  const colors = SURFACE_COLORS[key] ?? SURFACE_COLORS.hard;
  const gradId = `court-${key}`;
  return (
    <svg viewBox="0 0 400 200" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.base} />
          <stop offset="100%" stopColor={colors.deep} />
        </linearGradient>
        <linearGradient id="courtSweep" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill={`url(#${gradId})`} />
      <g stroke="#ffffff" strokeWidth="3" fill="none" opacity="0.85">
        <rect x="18" y="14" width="364" height="172" rx="4" />
        <rect x="70" y="14" width="260" height="172" />
        {/* service boxes */}
        <line x1="70" y1="100" x2="330" y2="100" />
        <line x1="200" y1="14" x2="200" y2="86" />
        <line x1="200" y1="114" x2="200" y2="186" />
        {/* singles sidelines */}
        <line x1="18" y1="44" x2="382" y2="44" strokeWidth="2" opacity="0.55" />
        <line x1="18" y1="156" x2="382" y2="156" strokeWidth="2" opacity="0.55" />
      </g>
      {showNet && (
        <g>
          <line x1="70" y1="100" x2="330" y2="100" stroke="#1f2937" strokeWidth="5" opacity="0.8" />
          <line x1="70" y1="100" x2="330" y2="100" stroke="#ffffff" strokeWidth="1.4" opacity="0.9" />
        </g>
      )}
      {/* subtle light sweep */}
      <rect width="400" height="200" fill="url(#courtSweep)" opacity="0.16" />
    </svg>
  );
}

/** Small surface badge */
export function SurfaceBadge({ surface, className }: { surface: string; className?: string }) {
  const key = (surface || "").toLowerCase();
  const colors = SURFACE_COLORS[key] ?? SURFACE_COLORS.hard;
  const labels: Record<string, string> = {
    clay: "Saibro",
    hard: "Rápida",
    grass: "Grama",
    indoor: "Coberta",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-sm",
        className
      )}
      style={{ backgroundColor: `${colors.deep}cc` }}
    >
      <span className="size-1.5 rounded-full bg-white/85" aria-hidden="true" />
      {labels[key] ?? surface}
    </span>
  );
}
