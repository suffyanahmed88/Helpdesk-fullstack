import type { TicketCategory, TicketPriority, TicketStatus } from "@/types";

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  WAITING_CUSTOMER: "Waiting on Customer",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  BILLING: "Billing",
  TECHNICAL: "Technical",
  ACCOUNT: "Account",
  GENERAL: "General",
  OTHER: "Other",
};

export const STATUS_STYLES: Record<TicketStatus, string> = {
  OPEN: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  IN_PROGRESS: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  WAITING_CUSTOMER: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
  RESOLVED: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  CLOSED: "bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border-neutral-500/20",
};

export const PRIORITY_STYLES: Record<TicketPriority, string> = {
  LOW: "bg-neutral-500/10 text-neutral-600 dark:text-neutral-400 border-neutral-500/20",
  MEDIUM: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  HIGH: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  URGENT: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
};

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = date.getTime() - Date.now();
  const diffMin = Math.round(diffMs / 60000);
  const abs = Math.abs(diffMin);

  if (abs < 1) return "just now";
  if (abs < 60) return diffMin < 0 ? `${abs}m ago` : `in ${abs}m`;
  const diffHr = Math.round(diffMin / 60);
  if (Math.abs(diffHr) < 24) return diffHr < 0 ? `${Math.abs(diffHr)}h ago` : `in ${Math.abs(diffHr)}h`;
  const diffDay = Math.round(diffHr / 24);
  return diffDay < 0 ? `${Math.abs(diffDay)}d ago` : `in ${Math.abs(diffDay)}d`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function slaState(slaDeadline: string, status: TicketStatus): "ok" | "warning" | "overdue" | "done" {
  if (status === "RESOLVED" || status === "CLOSED") return "done";
  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  if (diffMs < 0) return "overdue";
  if (diffMs < 2 * 60 * 60 * 1000) return "warning";
  return "ok";
}

export function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
