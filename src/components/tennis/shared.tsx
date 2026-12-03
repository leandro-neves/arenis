"use client";

import { cn } from "@/lib/utils";
import { addDaysKey, formatDateKey, WEEKDAY_SHORT, MONTH_SHORT, parseDateKey } from "@/lib/slots";

/** Horizontal scrollable date picker — One UI style chips */
export function DateStrip({
  value,
  onChange,
  days = 14,
  className,
}: {
  value: string;
  onChange: (date: string) => void;
  days?: number;
  className?: string;
}) {
  const today = formatDateKey(new Date());
  const items = Array.from({ length: days }, (_, i) => addDaysKey(today, i));

  return (
    <div
      role="tablist"
      aria-label="Escolher data"
      className={cn("flex gap-2 overflow-x-auto no-scrollbar py-1 -mx-1 px-1", className)}
    >
      {items.map((d) => {
        const parsed = parseDateKey(d);
        const selected = d === value;
        const isToday = d === today;
        return (
          <button
            key={d}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(d)}
            className={cn(
              "flex min-w-[3.75rem] flex-col items-center gap-0.5 rounded-[1.25rem] px-3 py-2.5 transition-all duration-200 active:scale-95",
              selected
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25"
                : "glass-chip text-foreground hover:bg-white/70 dark:hover:bg-white/10"
            )}
          >
            <span
              className={cn(
                "text-[11px] font-medium uppercase tracking-wide",
                selected ? "text-primary-foreground/80" : "text-muted-foreground"
              )}
            >
              {WEEKDAY_SHORT[parsed.getDay()]}
            </span>
            <span className={cn("text-lg font-bold leading-none", !selected && isToday && "text-primary")}>
              {parsed.getDate()}
            </span>
            <span
              className={cn(
                "text-[10px] font-medium",
                selected ? "text-primary-foreground/70" : "text-muted-foreground/80"
              )}
            >
              {isToday ? "hoje" : MONTH_SHORT[parsed.getMonth()]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Skeleton cards while loading */
export function CardSkeletons({ count = 3, height = "h-52" }: { count?: number; height?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn("glass rounded-[26px] p-4", height)}>
          <div className="flex h-full flex-col gap-3">
            <div className="h-24 rounded-[18px] bg-muted/60 animate-pulse" />
            <div className="h-4 w-2/3 rounded-full bg-muted/60 animate-pulse" />
            <div className="h-3 w-1/3 rounded-full bg-muted/40 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Friendly empty state */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass inner-highlight rounded-[26px] px-6 py-12 flex flex-col items-center text-center gap-3">
      <div className="grid size-16 place-items-center rounded-[22px] bg-primary/10 text-primary">{icon}</div>
      <h3 className="onui-title text-lg text-foreground">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">{description}</p>
      {action}
    </div>
  );
}
