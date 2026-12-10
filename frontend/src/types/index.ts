export interface User {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  middle_name: string;
  full_name: string;
  company_name: string;
  email: string;
  phone: string;
  role: 'superadmin' | 'employee' | 'company';
  is_active: boolean;
  is_employee: boolean;
  is_company: boolean;
  date_joined: string;
  last_login: string | null;
}

export interface Company {
  id: number;
  name: string;
  responsible_employee: User;
  responsible_name: string;
  company_user: User | null;
  company_username: string;
  chat_room_id: number | null;
  description: string;
  notes: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompanyFolder {
  id: number;
  employee: number;
  employee_name: string;
  companies: Company[];
}

export type TicketType = 'recurring' | 'incident' | 'service_request' | 'question';
export type TicketStatus = 'new' | 'open' | 'pending' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Ticket {
  id: number;
  number: string;
  title: string;
  description: string;
  ticket_type: TicketType;
  ticket_type_display: string;
  status: TicketStatus;
  status_display: string;
  priority: TicketPriority;
  priority_display: string;
  author: User;
  author_name: string;
  company: number;
  company_name: string;
  assigned_to: User | null;
  assigned_name: string;
  messages: TicketMessage[];
  history: TicketHistoryEntry[];
  messages_count: number;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  closed_at: string | null;
}

export interface TicketMessage {
  id: number;
  ticket?: number;
  author: User;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export interface TicketHistoryEntry {
  id: number;
  field_name: string;
  old_value: string;
  new_value: string;
  changed_by_name: string;
  created_at: string;
}

export interface ChatRoom {
  id: number;
  company: number;
  company_name: string;
  messages: ChatMessage[];
  last_message: {
    body: string;
    created_at: string;
    sender_name: string;
  } | null;
  unread_count: number;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  room_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: string;
  body: string;
  created_at: string;
  is_read: boolean;
}

export interface NetworkTopology {
  id: number;
  company: number;
  company_name: string;
  data: any;
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  updated_at: string;
}

export interface NetworkNode {
  id: number;
  label: string;
  node_type: string;
  node_type_display: string;
  ip_address: string;
  position_x: number;
  position_y: number;
  notes: string;
  properties: Record<string, any>;
}

export interface NetworkEdge {
  id: number;
  source: number;
  target: number;
  label: string;
  edge_type: string;
  source_label: string;
  target_label: string;
}

export interface Notification {
  id: number;
  type: string;
  type_display: string;
  title: string;
  body: string;
  link: string;
  affected_company_name: string;
  affected_employee_name: string;
  is_read: boolean;
  created_at: string;
}

export interface KnowledgeArticle {
  id: number;
  title: string;
  content: string;
  category: string;
  category_display: string;
  author: number;
  author_name: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Stats {
  status: string;
  label: string;
  count: number;
}
