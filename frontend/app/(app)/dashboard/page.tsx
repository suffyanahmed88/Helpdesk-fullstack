"use client";

import { Topbar } from "@/components/app-shell/topbar";
import { useAnalytics } from "@/hooks/use-directory";
import { useRequireRole } from "@/hooks/use-require-role";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/format";
import type { TicketPriority, TicketStatus } from "@/types";
import { AlertTriangle, CheckCircle2, Clock, Inbox, TimerReset, Zap } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  OPEN: "#3b82f6",
  IN_PROGRESS: "#f59e0b",
  WAITING_CUSTOMER: "#8b5cf6",
  RESOLVED: "#10b981",
  CLOSED: "#737373",
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: "#a3a3a3",
  MEDIUM: "#0ea5e9",
  HIGH: "#f97316",
  URGENT: "#ef4444",
};

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  tone?: string;
}) {
  return (
    <Card className="gap-2 py-4">
      <CardContent className="flex items-center justify-between px-4">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
        </div>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone ?? "bg-muted"}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { allowed } = useRequireRole(["ADMIN", "AGENT"]);
  const { data, isLoading } = useAnalytics(30);

  if (!allowed) return null;

  return (
    <>
      <Topbar title="Dashboard" />
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading || !data ? (
          <DashboardSkeleton />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Total tickets" value={data.summary.total_tickets} icon={Inbox} tone="bg-blue-500/10 text-blue-600 dark:text-blue-400" />
              <StatCard label="Open" value={data.summary.open_tickets} icon={Zap} tone="bg-sky-500/10 text-sky-600 dark:text-sky-400" />
              <StatCard label="Waiting on customer" value={data.summary.pending_tickets} icon={Clock} tone="bg-violet-500/10 text-violet-600 dark:text-violet-400" />
              <StatCard label="Resolved" value={data.summary.resolved_tickets} icon={CheckCircle2} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" />
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Overdue (SLA breached)" value={data.summary.overdue_tickets} icon={AlertTriangle} tone="bg-red-500/10 text-red-600 dark:text-red-400" />
              <StatCard
                label="Avg. first response"
                value={data.summary.avg_response_time_hours != null ? `${data.summary.avg_response_time_hours}h` : "—"}
                icon={TimerReset}
                tone="bg-amber-500/10 text-amber-600 dark:text-amber-400"
              />
              <StatCard
                label="Avg. resolution time"
                value={data.summary.avg_resolution_time_hours != null ? `${data.summary.avg_resolution_time_hours}h` : "—"}
                icon={CheckCircle2}
                tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              />
              <StatCard label="Agents" value={data.agent_workload.length} icon={Inbox} tone="bg-neutral-500/10 text-neutral-600 dark:text-neutral-400" />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <Card className="xl:col-span-2">
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">Tickets over time</CardTitle>
                </CardHeader>
                <CardContent className="h-64 pl-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.tickets_over_time} margin={{ left: 0, right: 12, top: 8 }}>
                      <defs>
                        <linearGradient id="ticketFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                          <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={30}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} width={28} />
                      <Tooltip
                        contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        labelFormatter={(d: any) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      />
                      <Area type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2} fill="url(#ticketFill)" name="Tickets created" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">Tickets by status</CardTitle>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.tickets_by_status}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={2}
                        strokeWidth={0}
                      >
                        {data.tickets_by_status.map((entry) => (
                          <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        formatter={(value: any, _name: any, entry: any) => [value, STATUS_LABELS[entry.payload.status as TicketStatus]]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1">
                    {data.tickets_by_status.map((s) => (
                      <div key={s.status} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[s.status] }} />
                        {STATUS_LABELS[s.status as TicketStatus]}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">Tickets by priority</CardTitle>
                </CardHeader>
                <CardContent className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.tickets_by_priority} margin={{ left: -20 }}>
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis
                        dataKey="priority"
                        tickFormatter={(p) => PRIORITY_LABELS[p as TicketPriority]}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: "var(--muted)" }}
                        contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {data.tickets_by_priority.map((entry) => (
                          <Cell key={entry.priority} fill={PRIORITY_COLORS[entry.priority]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">Agent workload</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.agent_workload.map((a) => {
                    const pct = a.total_tickets > 0 ? Math.round((a.open_tickets / Math.max(...data.agent_workload.map((x) => x.total_tickets), 1)) * 100) : 0;
                    return (
                      <div key={a.agent_id} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{a.agent_name}</span>
                          <span className="text-muted-foreground">{a.open_tickets} open · {a.total_tickets} total</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}
