"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Activity,
  CalendarCheck2,
  CircleDollarSign,
  Clock3,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchStats, qk } from "@/lib/api";
import { formatBRL, formatShortDate, WEEKDAY_SHORT, parseDateKey } from "@/lib/slots";
import type { StatsResponse } from "@/lib/types";
import { SurfaceBadge } from "@/components/tennis/visuals";

function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  delay,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  hint: string;
  delay: number;
  accent?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="glass inner-highlight rounded-[24px] p-5 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <span
          className={
            accent
              ? "grid size-10 place-items-center rounded-[14px] bg-tennis/25 border border-tennis/30 text-tennis-foreground"
              : "grid size-10 place-items-center rounded-[14px] bg-primary/10 border border-primary/15 text-primary"
          }
        >
          <Icon className="size-5" />
        </span>
      </div>
      <div>
        <p className="onui-title text-2xl text-foreground leading-none">{value}</p>
        <p className="text-[13px] font-semibold text-muted-foreground mt-1.5">{label}</p>
        <p className="text-[11px] text-muted-foreground/70 mt-0.5">{hint}</p>
      </div>
    </motion.div>
  );
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-2xl px-3.5 py-2.5 text-xs">
      <p className="font-bold text-foreground mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-muted-foreground">
          {p.name === "count" ? "Reservas" : "Receita"}:{" "}
          <span className="font-semibold text-foreground">
            {p.name === "revenue" ? formatBRL(p.value) : p.value}
          </span>
        </p>
      ))}
    </div>
  );
}

export function AdminDashboard({ pin }: { pin: string }) {
  const { data: stats, isLoading, error } = useQuery<StatsResponse>({
    queryKey: qk.stats,
    queryFn: () => fetchStats(pin),
  });

  if (error) {
    return (
      <div className="glass rounded-[26px] p-10 text-center text-sm text-muted-foreground">
        Não foi possível carregar as métricas.
      </div>
    );
  }

  if (isLoading || !stats) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass rounded-[24px] h-40 animate-pulse" />
        ))}
      </div>
    );
  }

  const chartData = stats.days.map((d) => ({
    ...d,
    day: formatShortDate(d.date),
    weekday: WEEKDAY_SHORT[parseDateKey(d.date).getDay()],
  }));

  return (
    <div className="flex flex-col gap-5">
      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={CalendarCheck2}
          label="Reservas hoje"
          value={String(stats.today.count)}
          hint={`ocupa ${stats.occupancyToday}% da grade`}
          delay={0}
        />
        <KpiCard
          icon={CircleDollarSign}
          label="Receita hoje"
          value={formatBRL(stats.today.revenue)}
          hint="sessões confirmadas"
          delay={0.06}
        />
        <KpiCard
          icon={TrendingUp}
          label="Receita do mês"
          value={formatBRL(stats.month.revenue)}
          hint={`${stats.month.count} reservas no mês`}
          delay={0.12}
        />
        <KpiCard
          icon={Activity}
          label="Quadras ativas"
          value={`${stats.activeCourts}/${stats.totalCourts}`}
          hint="prontas para jogo"
          delay={0.18}
          accent
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Chart */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22, duration: 0.4 }}
          className="glass inner-highlight rounded-[26px] p-5 sm:p-6 lg:col-span-3"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="onui-title text-lg text-foreground">Reservas · últimos 14 dias</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Volume diário de sessões confirmadas</p>
            </div>
            <span className="pill glass-chip px-3 py-1.5 text-[11px] font-bold text-primary flex items-center gap-1.5">
              <Clock3 className="size-3" /> tempo real
            </span>
          </div>
          <div className="chart-wrap h-56 sm:h-64 -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" className="chart-stop-strong" />
                    <stop offset="100%" className="chart-stop-soft" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" vertical={false} />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  strokeWidth={2.5}
                  fill="url(#areaFill)"
                  activeDot={{ r: 5, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* Upcoming */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.4 }}
          className="glass inner-highlight rounded-[26px] p-5 sm:p-6 lg:col-span-2 flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="onui-title text-lg text-foreground">Próximas sessões</h2>
            <Users className="size-4 text-muted-foreground" />
          </div>
          <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto nice-scroll pr-1">
            {stats.upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhuma sessão agendada para os próximos dias.
              </p>
            ) : (
              stats.upcoming.map((r) => (
                <div key={r.id} className="glass-chip rounded-[16px] px-3.5 py-3 flex items-center gap-3">
                  <div className="text-center shrink-0 w-12">
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">
                      {WEEKDAY_SHORT[parseDateKey(r.date).getDay()]}
                    </p>
                    <p className="onui-title text-lg leading-none text-foreground">
                      {parseDateKey(r.date).getDate()}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[13px] font-bold text-foreground truncate">{r.customerName}</p>
                      <SurfaceBadge surface={r.surface} className="scale-90 origin-left" />
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
                      {r.startTime}–{r.endTime} · {r.courtName} · {formatBRL(r.totalPrice)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.section>
      </div>

      {/* Top courts */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.34, duration: 0.4 }}
        className="glass inner-highlight rounded-[26px] p-5 sm:p-6"
      >
        <h2 className="onui-title text-lg text-foreground mb-4">Quadras mais procuradas</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {stats.topCourts.map((c, i) => {
            const max = Math.max(...stats.topCourts.map((x) => x.count), 1);
            const pct = Math.round((c.count / max) * 100);
            return (
              <div key={c.courtName} className="flex items-center gap-3.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary onui-title text-sm">
                  {i + 1}º
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-semibold text-foreground truncate">{c.courtName}</p>
                    <p className="text-xs font-bold text-primary shrink-0">{formatBRL(c.revenue)}</p>
                  </div>
                  <div className="h-2 rounded-full bg-muted/60 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ delay: 0.4 + i * 0.08, duration: 0.6, ease: "easeOut" }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
