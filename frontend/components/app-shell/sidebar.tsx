"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import { LayoutDashboard, Inbox, Users, UserCog, LifeBuoy } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export function Sidebar() {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user) return null;

  const items: NavItem[] = [];
  if (user.role !== "CUSTOMER") {
    items.push({ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard });
  }
  items.push({ href: "/tickets", label: user.role === "CUSTOMER" ? "My Tickets" : "Tickets", icon: Inbox });
  if (user.role !== "CUSTOMER") {
    items.push({ href: "/customers", label: "Customers", icon: Users });
  }
  if (user.role === "ADMIN") {
    items.push({ href: "/agents", label: "Agents", icon: UserCog });
  }

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-border px-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <LifeBuoy className="h-4 w-4" />
        </div>
        <span className="text-sm font-semibold tracking-tight">Helpdesk</span>
      </div>
      <nav className="flex-1 space-y-0.5 px-3 py-4">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border p-3">
        <div className="rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">{user.full_name}</p>
          <p className="capitalize">{user.role.toLowerCase()}</p>
        </div>
      </div>
    </aside>
  );
}
