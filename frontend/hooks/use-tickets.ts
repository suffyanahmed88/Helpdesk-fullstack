"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import type {
  ActivityLogEntry,
  Paginated,
  Tag,
  TicketCategory,
  TicketDetail,
  TicketListItem,
  TicketMessage,
  TicketPriority,
  TicketStatus,
} from "@/types";

export interface TicketFilters {
  page?: number;
  page_size?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assigned_agent_id?: string;
  customer_id?: string;
  q?: string;
  sort_by?: string;
  sort_dir?: string;
}

export function useTickets(filters: TicketFilters) {
  return useQuery({
    queryKey: ["tickets", filters],
    queryFn: () => api.get<Paginated<TicketListItem>>("/tickets", filters as Record<string, string | number | undefined>),
  });
}

export function useTicket(id: string | undefined) {
  return useQuery({
    queryKey: ["ticket", id],
    queryFn: () => api.get<TicketDetail>(`/tickets/${id}`),
    enabled: !!id,
  });
}

export function useTicketMessages(id: string | undefined) {
  return useQuery({
    queryKey: ["ticket-messages", id],
    queryFn: () => api.get<TicketMessage[]>(`/tickets/${id}/messages`),
    enabled: !!id,
  });
}

export function useTicketActivity(id: string | undefined) {
  return useQuery({
    queryKey: ["ticket-activity", id],
    queryFn: () => api.get<ActivityLogEntry[]>(`/tickets/${id}/activity`),
    enabled: !!id,
  });
}

export function useTags() {
  return useQuery({
    queryKey: ["tags"],
    queryFn: () => api.get<Tag[]>("/tags"),
  });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { subject: string; description: string; priority: TicketPriority; category: TicketCategory }) =>
      api.post<TicketDetail>("/tickets", payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tickets"] }),
  });
}

export interface TicketUpdatePayload {
  status?: TicketStatus;
  priority?: TicketPriority;
  category?: TicketCategory;
  assigned_agent_id?: string;
  tag_ids?: string[];
}

export function useUpdateTicket(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: TicketUpdatePayload) => api.patch<TicketDetail>(`/tickets/${id}`, payload),
    onSuccess: (data) => {
      qc.setQueryData(["ticket", id], data);
      qc.invalidateQueries({ queryKey: ["tickets"] });
      qc.invalidateQueries({ queryKey: ["ticket-activity", id] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}

export function useAddMessage(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { body: string; is_internal: boolean }) =>
      api.post<TicketMessage>(`/tickets/${id}/messages`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ticket-messages", id] });
      qc.invalidateQueries({ queryKey: ["ticket-activity", id] });
      qc.invalidateQueries({ queryKey: ["ticket", id] });
    },
  });
}
