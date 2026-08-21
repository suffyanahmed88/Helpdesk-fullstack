"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Topbar } from "@/components/app-shell/topbar";
import { useAgents } from "@/hooks/use-directory";
import { useTickets, type TicketFilters } from "@/hooks/use-tickets";
import { useAuth } from "@/lib/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, PriorityBadge, CategoryBadge, SlaBadge, TagPill } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { NewTicketDialog } from "@/components/tickets/new-ticket-dialog";
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS, formatRelativeTime, initials } from "@/lib/format";
import { Search, Inbox, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import type { TicketCategory, TicketPriority, TicketStatus } from "@/types";

const ALL = "__all__";

export default function TicketsPage() {
  const { user } = useAuth();
  const isStaff = user?.role === "ADMIN" || user?.role === "AGENT";

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [status, setStatus] = useState<string>(ALL);
  const [priority, setPriority] = useState<string>(ALL);
  const [category, setCategory] = useState<string>(ALL);
  const [agentId, setAgentId] = useState<string>(ALL);
  const sortBy = "created_at";
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const { data: agents } = useAgents();

  const filters: TicketFilters = useMemo(
    () => ({
      page,
      page_size: 20,
      q: debouncedSearch || undefined,
      status: status !== ALL ? (status as TicketStatus) : undefined,
      priority: priority !== ALL ? (priority as TicketPriority) : undefined,
      category: category !== ALL ? (category as TicketCategory) : undefined,
      assigned_agent_id: agentId !== ALL ? agentId : undefined,
      sort_by: sortBy,
      sort_dir: sortDir,
    }),
    [page, debouncedSearch, status, priority, category, agentId, sortBy, sortDir]
  );

  const { data, isLoading } = useTickets(filters);

  function resetPage(setter: (v: string) => void) {
    return (v: string | null) => {
      setter(v ?? ALL);
      setPage(1);
    };
  }

  return (
    <>
      <Topbar title={isStaff ? "Ticket Inbox" : "My Tickets"} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-6 py-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search tickets…"
              className="h-8 pl-8"
              value={search}
              onChange={(e) => resetPage(setSearch)(e.target.value)}
            />
          </div>

          <Select value={status} onValueChange={resetPage(setStatus)}>
            <SelectTrigger size="sm" className="h-8 w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={priority} onValueChange={resetPage(setPriority)}>
            <SelectTrigger size="sm" className="h-8 w-[130px]"><SelectValue placeholder="Priority" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All priorities</SelectItem>
              {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={category} onValueChange={resetPage(setCategory)}>
            <SelectTrigger size="sm" className="h-8 w-[140px]"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All categories</SelectItem>
              {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isStaff && (
            <Select value={agentId} onValueChange={resetPage(setAgentId)}>
              <SelectTrigger size="sm" className="h-8 w-[150px]"><SelectValue placeholder="Agent" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All agents</SelectItem>
                {agents?.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.full_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5"
            onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortDir === "desc" ? "Newest" : "Oldest"}
          </Button>

          <div className="ml-auto">{!isStaff && <NewTicketDialog />}</div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-lg" />
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Inbox}
                title="No tickets found"
                description={isStaff ? "Try adjusting your filters." : "You haven't created any support tickets yet."}
                action={!isStaff ? <NewTicketDialog /> : undefined}
              />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {data.items.map((t) => (
                <li key={t.id}>
                  <Link
                    href={`/tickets/${t.id}`}
                    className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{t.subject}</p>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span>{t.customer.full_name}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(t.created_at)}</span>
                        {t.tags.slice(0, 2).map((tag) => (
                          <TagPill key={tag.id} name={tag.name} color={tag.color} />
                        ))}
                      </div>
                    </div>

                    <div className="hidden items-center gap-2 md:flex">
                      <CategoryBadge category={t.category} />
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>

                    <div className="hidden w-40 shrink-0 lg:block">
                      <SlaBadge deadline={t.sla_deadline} status={t.status} />
                    </div>

                    <div className="shrink-0">
                      {t.assigned_agent ? (
                        <Avatar className="h-7 w-7 border border-border">
                          <AvatarFallback className="text-[10px]">{initials(t.assigned_agent.full_name)}</AvatarFallback>
                        </Avatar>
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-border text-[10px] text-muted-foreground">
                          —
                        </div>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {data && data.pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-6 py-3 text-sm">
            <span className="text-muted-foreground">
              Page {data.page} of {data.pages} · {data.total} tickets
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
