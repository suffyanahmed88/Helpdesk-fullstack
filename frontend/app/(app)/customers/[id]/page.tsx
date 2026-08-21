"use client";

import { use } from "react";
import Link from "next/link";
import { Topbar } from "@/components/app-shell/topbar";
import { useCustomer } from "@/hooks/use-directory";
import { useTickets } from "@/hooks/use-tickets";
import { useRequireRole } from "@/hooks/use-require-role";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, PriorityBadge } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { initials, formatDate, formatRelativeTime } from "@/lib/format";
import { ArrowLeft, Building2, Mail, Inbox } from "lucide-react";

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { allowed } = useRequireRole(["ADMIN", "AGENT"]);
  const { data: customer, isLoading } = useCustomer(id);
  const { data: tickets, isLoading: ticketsLoading } = useTickets({ customer_id: id, page_size: 10 });

  if (!allowed) return null;

  if (isLoading || !customer) {
    return (
      <>
        <Topbar title="Customer" />
        <div className="flex-1 space-y-4 p-6">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar />
      <div className="flex-1 overflow-y-auto p-6">
        <Link href="/customers" className="mb-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to customers
        </Link>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <Card className="h-fit">
            <CardContent className="space-y-4 pt-6 text-center">
              <Avatar className="mx-auto h-16 w-16 border border-border">
                <AvatarFallback className="text-lg">{initials(customer.full_name)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-base font-semibold">{customer.full_name}</p>
                <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" />
                  {customer.email}
                </p>
              </div>
              {customer.company && (
                <p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  {customer.company}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="rounded-lg bg-muted/60 p-3">
                  <p className="text-lg font-semibold">{customer.total_tickets}</p>
                  <p className="text-xs text-muted-foreground">Total tickets</p>
                </div>
                <div className="rounded-lg bg-muted/60 p-3">
                  <p className="text-lg font-semibold">{customer.open_tickets}</p>
                  <p className="text-xs text-muted-foreground">Open tickets</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Customer since {formatDate(customer.created_at)}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Recent tickets</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              {ticketsLoading ? (
                <Skeleton className="h-40 w-full" />
              ) : !tickets || tickets.items.length === 0 ? (
                <EmptyState icon={Inbox} title="No tickets from this customer yet" />
              ) : (
                <ul className="divide-y divide-border">
                  {tickets.items.map((t) => (
                    <li key={t.id}>
                      <Link href={`/tickets/${t.id}`} className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/40">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{t.subject}</p>
                          <p className="text-xs text-muted-foreground">{formatRelativeTime(t.created_at)}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <PriorityBadge priority={t.priority} />
                          <StatusBadge status={t.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
