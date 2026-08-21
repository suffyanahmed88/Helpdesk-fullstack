"use client";

import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMarkNotificationRead, useNotifications, useUnreadCount } from "@/hooks/use-notifications";
import { formatRelativeTime } from "@/lib/format";
import { EmptyState } from "@/components/empty-state";
import { BellOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NotificationItem } from "@/types";

export function NotificationBell() {
  const { data: unread } = useUnreadCount();
  const { data: notifications, isLoading } = useNotifications(1);
  const markRead = useMarkNotificationRead();
  const router = useRouter();

  function handleClick(n: NotificationItem) {
    if (!n.is_read) markRead.mutate(n.id);
    if (n.ticket_id) router.push(`/tickets/${n.ticket_id}`);
  }

  const count = unread?.unread_count ?? 0;

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon" className="relative h-8 w-8" />}>
        <Bell className="h-4 w-4" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notifications</p>
          {count > 0 && <span className="text-xs text-muted-foreground">{count} unread</span>}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {isLoading && <div className="p-4 text-sm text-muted-foreground">Loading…</div>}
          {!isLoading && (!notifications || notifications.items.length === 0) && (
            <div className="p-2">
              <EmptyState icon={BellOff} title="You're all caught up" description="New notifications will show up here." />
            </div>
          )}
          {notifications?.items.map((n) => (
            <button
              key={n.id}
              onClick={() => handleClick(n)}
              className={cn(
                "flex w-full flex-col gap-0.5 border-b border-border/60 px-4 py-3 text-left text-sm transition-colors last:border-b-0 hover:bg-muted/60",
                !n.is_read && "bg-primary/5"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-medium">{n.title}</span>
                {!n.is_read && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
              </div>
              <span className="text-muted-foreground">{n.message}</span>
              <span className="text-xs text-muted-foreground">{formatRelativeTime(n.created_at)}</span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
