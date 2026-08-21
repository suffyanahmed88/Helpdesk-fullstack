"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useSearch } from "@/hooks/use-directory";
import { Ticket, User, Users } from "lucide-react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 250);
  const { data, isFetching } = useSearch(debounced);
  const router = useRouter();

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  function go(url: string) {
    setOpen(false);
    setQuery("");
    router.push(url);
  }

  const hasResults = data && (data.tickets.length || data.customers.length || data.agents.length);

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Search" description="Search tickets, customers, and agents">
      <CommandInput placeholder="Search tickets, customers, agents…" value={query} onValueChange={setQuery} />
      <CommandList>
        {!isFetching && debounced && !hasResults && <CommandEmpty>No results found.</CommandEmpty>}
        {!debounced && <CommandEmpty>Type to search across your helpdesk.</CommandEmpty>}

        {!!data?.tickets.length && (
          <CommandGroup heading="Tickets">
            {data.tickets.map((r) => (
              <CommandItem key={r.id} onSelect={() => go(r.url)} className="gap-2">
                <Ticket className="h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>{r.title}</span>
                  <span className="text-xs text-muted-foreground">{r.subtitle}</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!!data?.customers.length && (
          <CommandGroup heading="Customers">
            {data.customers.map((r) => (
              <CommandItem key={r.id} onSelect={() => go(r.url)} className="gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>{r.title}</span>
                  <span className="text-xs text-muted-foreground">{r.subtitle}</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!!data?.agents.length && (
          <CommandGroup heading="Agents">
            {data.agents.map((r) => (
              <CommandItem key={r.id} onSelect={() => go(r.url)} className="gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>{r.title}</span>
                  <span className="text-xs text-muted-foreground">{r.subtitle}</span>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
