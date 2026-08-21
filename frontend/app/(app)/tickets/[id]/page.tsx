"use client";

import { use, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Topbar } from "@/components/app-shell/topbar";
import { useAuth } from "@/lib/auth-context";
import { useAgents } from "@/hooks/use-directory";
import {
  useTags,
  useTicket,
  useTicketActivity,
  useTicketMessages,
  useUpdateTicket,
} from "@/hooks/use-tickets";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { StatusBadge, PriorityBadge, CategoryBadge, SlaBadge, TagPill } from "@/components/badges";
import { Conversation } from "@/components/tickets/conversation";
import { ReplyBox } from "@/components/tickets/reply-box";
import { ActivityTimeline } from "@/components/tickets/activity-timeline";
import { CATEGORY_LABELS, PRIORITY_LABELS, STATUS_LABELS, formatDate, initials } from "@/lib/format";
import { ApiError } from "@/lib/api-client";
import { ArrowLeft, Building2 } from "lucide-react";

export default function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const isStaff = user?.role === "ADMIN" || user?.role === "AGENT";

  const { data: ticket, isLoading, error } = useTicket(id);
  const { data: messages, isLoading: messagesLoading } = useTicketMessages(id);
  const { data: activity } = useTicketActivity(id);
  const { data: agents } = useAgents();
  const { data: tags } = useTags();
  const updateTicket = useUpdateTicket(id);

  const [tab, setTab] = useState("conversation");

  if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
    return (
      <>
        <Topbar title="Ticket" />
        <div className="flex-1 p-6">
          <Link href="/tickets" className="mb-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to tickets
          </Link>
          <div className="rounded-xl border border-dashed border-border py-16 text-center">
            <p className="text-sm font-medium">
              {error.status === 403 ? "You don't have access to this ticket" : "Ticket not found"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {error.status === 403 ? "This ticket belongs to another customer." : "It may have been removed."}
            </p>
          </div>
        </div>
      </>
    );
  }

  if (isLoading || !ticket) {
    return (
      <>
        <Topbar title="Ticket" />
        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </>
    );
  }

  async function handleUpdate(payload: Parameters<typeof updateTicket.mutateAsync>[0], successMessage: string) {
    try {
      await updateTicket.mutateAsync(payload);
      toast.success(successMessage);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update ticket");
    }
  }

  function toggleTag(tagId: string) {
    const current = ticket!.tags.map((t) => t.id);
    const next = current.includes(tagId) ? current.filter((t) => t !== tagId) : [...current, tagId];
    handleUpdate({ tag_ids: next }, "Tags updated");
  }

  return (
    <>
      <Topbar />
      <div className="flex-1 overflow-y-auto">
        <div className="border-b border-border px-6 py-4">
          <Link href="/tickets" className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to tickets
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <h1 className="text-lg font-semibold tracking-tight">{ticket.subject}</h1>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
                <CategoryBadge category={ticket.category} />
                {ticket.tags.map((t) => (
                  <TagPill key={t.id} name={t.name} color={t.color} />
                ))}
              </div>
            </div>
            <SlaBadge deadline={ticket.sla_deadline} status={ticket.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 xl:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-4">
            <Card>
              <CardContent className="pt-0">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{ticket.description}</p>
              </CardContent>
            </Card>

            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="conversation">Conversation</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
              </TabsList>
              <TabsContent value="conversation" className="space-y-4">
                {messagesLoading || !messages ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  <Conversation messages={messages} />
                )}
                <ReplyBox ticketId={id} isStaff={isStaff} />
              </TabsContent>
              <TabsContent value="activity">
                <Card>
                  <CardContent className="pt-4">
                    <ActivityTimeline entries={activity ?? []} />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Customer</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9 border border-border">
                    <AvatarFallback className="text-xs">{initials(ticket.customer.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{ticket.customer.full_name}</p>
                    <p className="truncate text-xs text-muted-foreground">{ticket.customer.email}</p>
                  </div>
                </div>
                {ticket.customer.company && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Building2 className="h-3.5 w-3.5" />
                    {ticket.customer.company}
                  </p>
                )}
                {isStaff && (
                  <Link href={`/customers/${ticket.customer.id}`} className="text-xs font-medium text-primary hover:underline">
                    View customer profile →
                  </Link>
                )}
              </CardContent>
            </Card>

            {isStaff && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-semibold">Ticket properties</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <PropertyField label="Status">
                    <Select value={ticket.status} onValueChange={(v) => handleUpdate({ status: v as never }, "Status updated")}>
                      <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </PropertyField>

                  <PropertyField label="Priority">
                    <Select value={ticket.priority} onValueChange={(v) => handleUpdate({ priority: v as never }, "Priority updated")}>
                      <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </PropertyField>

                  <PropertyField label="Category">
                    <Select value={ticket.category} onValueChange={(v) => handleUpdate({ category: v as never }, "Category updated")}>
                      <SelectTrigger size="sm" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </PropertyField>

                  <PropertyField label="Assigned agent">
                    <Select
                      value={ticket.assigned_agent?.id ?? "__unassigned__"}
                      onValueChange={(v) => v && v !== "__unassigned__" && handleUpdate({ assigned_agent_id: v }, "Assignee updated")}
                    >
                      <SelectTrigger size="sm" className="w-full"><SelectValue placeholder="Unassigned" /></SelectTrigger>
                      <SelectContent>
                        {!ticket.assigned_agent && <SelectItem value="__unassigned__">Unassigned</SelectItem>}
                        {agents?.map((a) => (
                          <SelectItem key={a.id} value={a.id}>{a.full_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </PropertyField>

                  <Separator />

                  <PropertyField label="Tags">
                    <div className="flex flex-wrap gap-1.5">
                      {tags?.map((t) => {
                        const active = ticket.tags.some((x) => x.id === t.id);
                        return (
                          <button
                            key={t.id}
                            onClick={() => toggleTag(t.id)}
                            className="transition-opacity"
                            style={{ opacity: active ? 1 : 0.35 }}
                          >
                            <TagPill name={t.name} color={t.color} />
                          </button>
                        );
                      })}
                      {!tags?.length && <p className="text-xs text-muted-foreground">No tags yet</p>}
                    </div>
                  </PropertyField>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-0 text-xs text-muted-foreground">
                <div className="flex justify-between"><span>Created</span><span className="text-foreground">{formatDate(ticket.created_at)}</span></div>
                <div className="flex justify-between"><span>Last updated</span><span className="text-foreground">{formatDate(ticket.updated_at)}</span></div>
                <div className="flex justify-between"><span>SLA deadline</span><span className="text-foreground">{formatDate(ticket.sla_deadline)}</span></div>
                {ticket.resolved_at && (
                  <div className="flex justify-between"><span>Resolved</span><span className="text-foreground">{formatDate(ticket.resolved_at)}</span></div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}

function PropertyField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}
