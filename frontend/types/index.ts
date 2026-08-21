export type UserRole = "ADMIN" | "AGENT" | "CUSTOMER";

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TicketCategory = "BILLING" | "TECHNICAL" | "ACCOUNT" | "GENERAL" | "OTHER";

export type NotificationType =
  | "TICKET_ASSIGNED"
  | "CUSTOMER_REPLY"
  | "AGENT_REPLY"
  | "STATUS_CHANGE"
  | "SLA_OVERDUE";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  company: string | null;
  created_at: string;
}

export interface CustomerDetail extends Customer {
  total_tickets: number;
  open_tickets: number;
}

export interface Agent extends User {
  open_ticket_count: number;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface TicketListItem {
  id: string;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  customer: Customer;
  assigned_agent: User | null;
  tags: Tag[];
  sla_deadline: string;
  created_at: string;
  updated_at: string;
}

export interface TicketDetail extends TicketListItem {
  description: string;
  resolved_at: string | null;
  first_response_at: string | null;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  author: User;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export interface ActivityLogEntry {
  id: string;
  ticket_id: string;
  actor: User;
  action: string;
  meta: Record<string, unknown> | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  ticket_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface AnalyticsSummary {
  total_tickets: number;
  open_tickets: number;
  pending_tickets: number;
  resolved_tickets: number;
  overdue_tickets: number;
  avg_response_time_hours: number | null;
  avg_resolution_time_hours: number | null;
}

export interface AnalyticsResponse {
  summary: AnalyticsSummary;
  tickets_over_time: { date: string; count: number }[];
  tickets_by_status: { status: string; count: number }[];
  tickets_by_priority: { priority: string; count: number }[];
  agent_workload: { agent_id: string; agent_name: string; open_tickets: number; total_tickets: number }[];
}

export interface SearchResult {
  id: string;
  type: "ticket" | "customer" | "agent";
  title: string;
  subtitle: string;
  url: string;
}

export interface SearchResponse {
  tickets: SearchResult[];
  customers: SearchResult[];
  agents: SearchResult[];
}
