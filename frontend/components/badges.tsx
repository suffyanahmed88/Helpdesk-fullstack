import { cn } from "@/lib/utils";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  PRIORITY_STYLES,
  STATUS_LABELS,
  STATUS_STYLES,
  formatRelativeTime,
  slaState,
} from "@/lib/format";
import type { TicketCategory, TicketPriority, TicketStatus } from "@/types";
import { AlertTriangle, Clock, CheckCircle2 } from "lucide-react";

export function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS_STYLES[status]
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        PRIORITY_STYLES[priority]
      )}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function SlaBadge({ deadline, status }: { deadline: string; status: TicketStatus }) {
  const state = slaState(deadline, status);
  if (state === "done") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Closed within SLA
      </span>
    );
  }
  if (state === "overdue") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-600 dark:text-red-400">
        <AlertTriangle className="h-3.5 w-3.5" />
        Overdue {formatRelativeTime(deadline)}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        state === "warning"
          ? "border-orange-500/20 bg-orange-500/10 text-orange-600 dark:text-orange-400"
          : "border-border bg-muted text-muted-foreground"
      )}
    >
      <Clock className="h-3.5 w-3.5" />
      Due {formatRelativeTime(deadline)}
    </span>
  );
}

export function TagPill({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium"
      style={{
        borderColor: `${color}33`,
        backgroundColor: `${color}14`,
        color,
      }}
    >
      {name}
    </span>
  );
}
