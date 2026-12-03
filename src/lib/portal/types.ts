export type OrderStatus =
  | "quote_requested" | "under_review" | "negotiating" | "quote_sent" | "quote_agreed"
  | "artwork_pending" | "artwork_review" | "artwork_approved" | "in_production" | "quality_check"
  | "ready_for_delivery" | "completed" | "on_hold" | "cancelled";

export type PaymentStatus = "not_set" | "quote_pending" | "unpaid" | "partially_paid" | "paid" | "refunded" | "cancelled";

export type DeliveryStatus =
  | "not_scheduled" | "scheduled" | "processing" | "ready_for_dispatch" | "dispatched" | "in_transit"
  | "ready_for_collection" | "delivered" | "delivery_failed" | "returned" | "cancelled";

export type OrderItem = {
  id: string;
  order_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number | null;
  subtotal: number | null;
};

export type OrderCharge = {
  id: string;
  kind: "delivery" | "other" | "discount";
  label: string;
  amount: number;
  sort_order: number;
  discount_type?: "fixed" | "percent" | null;
  discount_value?: number | null;
};

export type StatusHistoryEntry = {
  id: string;
  status: string;
  description: string | null;
  created_at: string;
};

export type Customer = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  company_name: string | null;
  address?: string | null;
};

export type Order = {
  id: string;
  order_number: string;
  order_date: string;
  total_amount: number | null;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  delivery_status: DeliveryStatus;
  delivery_address: string | null;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  tracking_number: string | null;
  notes: string | null;
  claimed_by: string | null;
  claimed_at: string | null;
  order_items: OrderItem[];
  order_charges?: OrderCharge[];
  order_status_history?: StatusHistoryEntry[];
  customers?: Customer | null;
};

export type Message = {
  id: string;
  order_id?: string;
  sender_id: string;
  sender_role: "customer" | "agent" | "super_admin";
  body: string;
  attachment_url: string | null;
  attachment_name: string | null;
  created_at: string;
  kind?: "text" | "quote" | "event";
  quote_id?: string | null;
};

export type AppNotification = {
  id: string;
  type: string;
  order_id: string | null;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
};

export type StaffMember = { user_id: string; email: string; role: "agent" | "super_admin"; created_at: string; display_name: string | null; active: boolean; open_orders: number };

export type StaffName = { user_id: string; role: "agent" | "super_admin"; first_name: string };

export type Spec = { label: string; value: string };

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  description: string | null;
};

export type AdminProduct = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string | null;
  image_url: string | null;
  image_public_id: string | null;
  gallery: string[];
  specs: Spec[];
  price_from: number | null;
  min_quantity: number | null;
  turnaround_min_days: number | null;
  turnaround_max_days: number | null;
  lane: "instant" | "estimate" | "bespoke";
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  product_categories?: { name: string } | null;
};

export type Role = "customer" | "agent" | "super_admin";

export type PaymentDetails = {
  bank_name: string;
  account_name: string;
  account_number: string;
  instructions: string | null;
  amount: number;
  reference: string;
};

export type OrderPayment = {
  id: string;
  order_id: string;
  amount: number;
  proof_url: string | null;
  proof_name: string | null;
  note: string | null;
  status: "submitted" | "confirmed" | "rejected";
  submitted_at: string;
  reviewed_at: string | null;
  review_note: string | null;
};

export type PaymentSettings = { bank_name: string; account_name: string; account_number: string; instructions: string | null };

export type QuoteSnapshot = {
  order_number: string;
  delivery_address: string | null;
  items: { name: string; quantity: number; unit_price: number | null; subtotal: number | null }[];
  charges: { kind: "delivery" | "other" | "discount"; label: string; amount: number; discount_type: "fixed" | "percent" | null; discount_value: number | null }[];
  items_total: number;
};

export type Quote = {
  id: string;
  order_id: string;
  version: number;
  status: "sent" | "accepted" | "replaced" | "withdrawn";
  total: number;
  snapshot: QuoteSnapshot;
  valid_until: string;
  note: string | null;
  created_at: string;
  accepted_at: string | null;
};

export type Dashboard = {
  period_days: number;
  new_requests: number;
  requests_today: number;
  waiting: number;
  oldest_wait_seconds: number | null;
  median_first_reply_seconds: number | null;
  quotes_sent: number;
  quotes_accepted: number;
  accepted_value: number;
  paid_revenue: number;
  overdue: number;
  weekly_revenue: { week: string; amount: number }[];
  orders_by_status: { status: string; count: number }[];
  top_products: { name: string; orders: number; quantity: number; value: number }[];
  staff: { name: string; role: string; claimed: number; quotes_sent: number; quotes_accepted: number; revenue: number; median_reply_seconds: number | null }[];
};

export type AuditEntry = { id: number; at: string; actor_name: string; actor_kind: string; action: string; summary: string; order_id: string | null };
