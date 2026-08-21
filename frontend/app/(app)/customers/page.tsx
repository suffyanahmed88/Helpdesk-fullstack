"use client";

import Link from "next/link";
import { Topbar } from "@/components/app-shell/topbar";
import { useCustomers } from "@/hooks/use-directory";
import { useRequireRole } from "@/hooks/use-require-role";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/empty-state";
import { initials, formatDate } from "@/lib/format";
import { Users, Building2 } from "lucide-react";

export default function CustomersPage() {
  const { allowed } = useRequireRole(["ADMIN", "AGENT"]);
  const { data, isLoading } = useCustomers();

  if (!allowed) return null;

  return (
    <>
      <Topbar title="Customers" />
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : !data || data.length === 0 ? (
          <EmptyState icon={Users} title="No customers yet" description="Customers appear here once they register." />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <ul className="divide-y divide-border">
              {data.map((c) => (
                <li key={c.id}>
                  <Link href={`/customers/${c.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/50">
                    <Avatar className="h-9 w-9 border border-border">
                      <AvatarFallback className="text-xs">{initials(c.full_name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{c.full_name}</p>
                      <p className="text-xs text-muted-foreground">{c.email}</p>
                    </div>
                    {c.company && (
                      <div className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                        <Building2 className="h-3.5 w-3.5" />
                        {c.company}
                      </div>
                    )}
                    <div className="hidden text-xs text-muted-foreground md:block">Joined {formatDate(c.created_at)}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
