"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Topbar } from "@/components/app-shell/topbar";
import { useAgents, useCreateAgent, useDeactivateAgent } from "@/hooks/use-directory";
import { useRequireRole } from "@/hooks/use-require-role";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/empty-state";
import { initials } from "@/lib/format";
import { ApiError } from "@/lib/api-client";
import { UserCog, Plus } from "lucide-react";

const schema = z.object({
  full_name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
type FormValues = z.infer<typeof schema>;

export default function AgentsPage() {
  const { allowed } = useRequireRole(["ADMIN"]);
  const { data: agents, isLoading } = useAgents();
  const createAgent = useCreateAgent();
  const deactivateAgent = useDeactivateAgent();
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (!allowed) return null;

  async function onSubmit(values: FormValues) {
    try {
      await createAgent.mutateAsync(values);
      toast.success("Agent created");
      setOpen(false);
      reset();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to create agent");
    }
  }

  async function toggleActive(id: string, currentlyActive: boolean) {
    try {
      await deactivateAgent.mutateAsync(id);
      toast.success(currentlyActive ? "Agent deactivated" : "Agent reactivated");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to update agent");
    }
  }

  return (
    <>
      <Topbar title="Agents" />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-4 flex justify-end">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button size="sm" className="gap-1.5" />}>
              <Plus className="h-4 w-4" />
              Add agent
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Add a new agent</DialogTitle>
                <DialogDescription>They&apos;ll be able to sign in immediately with these credentials.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Full name</Label>
                  <Input id="full_name" {...register("full_name")} />
                  {errors.full_name && <p className="text-xs text-destructive">{errors.full_name.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...register("email")} />
                  {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Temporary password</Label>
                  <Input id="password" type="password" {...register("password")} />
                  {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
                </div>
                <DialogFooter>
                  <Button type="submit" className="w-full" disabled={createAgent.isPending}>
                    {createAgent.isPending ? "Creating…" : "Create agent"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : !agents || agents.length === 0 ? (
          <EmptyState icon={UserCog} title="No agents yet" description="Add your first support agent to start assigning tickets." />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {agents.map((a) => (
              <Card key={a.id}>
                <CardContent className="space-y-3 pt-6">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10 border border-border">
                      <AvatarFallback>{initials(a.full_name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{a.full_name}</p>
                      <p className="truncate text-xs text-muted-foreground">{a.email}</p>
                    </div>
                    <Badge variant={a.is_active ? "default" : "secondary"} className="shrink-0">
                      {a.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2 text-xs">
                    <span className="text-muted-foreground">Open tickets</span>
                    <span className="font-semibold text-foreground">{a.open_ticket_count}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => toggleActive(a.id, a.is_active)}
                  >
                    {a.is_active ? "Deactivate" : "Reactivate"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
