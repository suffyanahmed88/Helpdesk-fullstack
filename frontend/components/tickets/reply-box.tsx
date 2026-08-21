"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAddMessage } from "@/hooks/use-tickets";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { Send, StickyNote, MessageSquare } from "lucide-react";

export function ReplyBox({ ticketId, isStaff }: { ticketId: string; isStaff: boolean }) {
  const [body, setBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const addMessage = useAddMessage(ticketId);

  async function submit() {
    if (!body.trim()) return;
    try {
      await addMessage.mutateAsync({ body, is_internal: isInternal });
      setBody("");
      toast.success(isInternal ? "Internal note added" : "Reply sent");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to send");
    }
  }

  return (
    <div
      className={cn(
        "rounded-xl border p-3 transition-colors",
        isInternal ? "border-amber-500/30 bg-amber-500/[0.05]" : "border-border bg-card"
      )}
    >
      {isStaff && (
        <div className="mb-2 flex gap-1">
          <button
            type="button"
            onClick={() => setIsInternal(false)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              !isInternal ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Reply to customer
          </button>
          <button
            type="button"
            onClick={() => setIsInternal(true)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              isInternal ? "bg-amber-500 text-white" : "text-muted-foreground hover:bg-muted"
            )}
          >
            <StickyNote className="h-3.5 w-3.5" />
            Internal note
          </button>
        </div>
      )}
      <Textarea
        placeholder={isInternal ? "Add a note visible only to your team…" : "Write a reply…"}
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        className="resize-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
      />
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {isInternal ? "Only visible to admins and agents" : "Visible to the customer"}
        </span>
        <Button size="sm" onClick={submit} disabled={!body.trim() || addMessage.isPending} className="gap-1.5">
          <Send className="h-3.5 w-3.5" />
          {isInternal ? "Add note" : "Send reply"}
        </Button>
      </div>
    </div>
  );
}
