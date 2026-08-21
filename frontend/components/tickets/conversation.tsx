"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatDateTime, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StickyNote } from "lucide-react";
import type { TicketMessage } from "@/types";

export function Conversation({ messages }: { messages: TicketMessage[] }) {
  if (messages.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No messages yet.</p>;
  }

  return (
    <div className="space-y-4">
      {messages.map((m) => (
        <div
          key={m.id}
          className={cn(
            "flex gap-3 rounded-xl border p-4",
            m.is_internal
              ? "border-amber-500/20 bg-amber-500/[0.06]"
              : m.author.role === "CUSTOMER"
                ? "border-border bg-card"
                : "border-primary/15 bg-primary/[0.04]"
          )}
        >
          <Avatar className="h-8 w-8 shrink-0 border border-border">
            <AvatarFallback className="text-[11px]">{initials(m.author.full_name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{m.author.full_name}</span>
              <span className="text-xs capitalize text-muted-foreground">{m.author.role.toLowerCase()}</span>
              {m.is_internal && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
                  <StickyNote className="h-3 w-3" />
                  Internal note
                </span>
              )}
              <span className="text-xs text-muted-foreground">{formatDateTime(m.created_at)}</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{m.body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
