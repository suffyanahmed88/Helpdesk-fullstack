"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@/types";

export function useRequireRole(roles: UserRole[]) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading || !user) return;
    if (!roles.includes(user.role)) router.replace("/tickets");
  }, [isLoading, user, roles, router]);

  return { user, allowed: !!user && roles.includes(user.role) };
}
