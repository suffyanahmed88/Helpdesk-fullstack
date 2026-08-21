import { formatDateTime } from "@/lib/format";
import type { ActivityLogEntry } from "@/types";
import {
  UserPlus,
  RefreshCcw,
  Flag,
  MessageSquare,
  StickyNote,
  Tag as TagIcon,
  CheckCircle2,
  PlusCircle,
} from "lucide-react";

const ACTION_ICON: Record<string, React.ElementType> = {
  TICKET_CREATED: PlusCircle,
  ASSIGNED: UserPlus,
  STATUS_CHANGED: RefreshCcw,
  PRIORITY_CHANGED: Flag,
  REPLY_ADDED: MessageSquare,
  NOTE_ADDED: StickyNote,
  TAG_ADDED: TagIcon,
  TAG_REMOVED: TagIcon,
  RESOLVED: CheckCircle2,
};

function describe(entry: ActivityLogEntry): string {
  const meta = entry.meta || {};
  switch (entry.action) {
    case "TICKET_CREATED":
      return "created this ticket";
    case "ASSIGNED":
      return `assigned this ticket to ${meta.agent_name ?? "an agent"}`;
    case "STATUS_CHANGED":
      return `changed status from ${String(meta.from).replace("_", " ")} to ${String(meta.to).replace("_", " ")}`;
    case "PRIORITY_CHANGED":
      return `changed priority from ${meta.from} to ${meta.to}`;
    case "REPLY_ADDED":
      return "replied to this ticket";
    case "NOTE_ADDED":
      return "added an internal note";
    case "TAG_ADDED":
      return `added tag "${meta.tag}"`;
    case "TAG_REMOVED":
      return `removed tag "${meta.tag}"`;
    case "RESOLVED":
      return "marked this ticket as resolved";
    default:
      return entry.action;
  }
}

export function ActivityTimeline({ entries }: { entries: ActivityLogEntry[] }) {
  if (entries.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No activity yet.</p>;
  }

  return (
    <ol className="space-y-4">
      {entries.map((entry, idx) => {
        const Icon = ACTION_ICON[entry.action] ?? RefreshCcw;
        return (
          <li key={entry.id} className="relative flex gap-3 pl-1">
            {idx < entries.length - 1 && (
              <span className="absolute left-[15px] top-7 h-[calc(100%-4px)] w-px bg-border" />
            )}
            <div className="z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-background">
              <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div className="pt-0.5 text-sm">
              <p>
                <span className="font-medium">{entry.actor.full_name}</span>{" "}
                <span className="text-muted-foreground">{describe(entry)}</span>
              </p>
              <p className="text-xs text-muted-foreground">{formatDateTime(entry.created_at)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
