"use client";
import { getSupabase } from "@/lib/supabase-browser";
import { SUPABASE_URL } from "@/lib/site";
import type {
  AuditEntry, Dashboard, AdminCategory, AdminProduct, AppNotification, Customer, Message, Order, OrderCharge, OrderItem, OrderPayment, PaymentDetails, PaymentSettings, Quote, StaffMember, StaffName,
} from "./types";

const db = () => getSupabase();

// Reads the session held in the browser (refreshed automatically), so a brief
// network hiccup never looks like being signed out. If there is genuinely no
// session, sign out locally so every screen agrees and sends you to sign in.
async function userId() {
  const { data } = await db().auth.getSession();
  if (!data.session) {
    await db().auth.signOut({ scope: "local" });
    throw new Error("Your session has ended. Please sign in again.");
  }
  return data.session.user.id;
}

async function callEdgeFunction<T = unknown>(name: string, body: unknown): Promise<T> {
  const { data } = await db().auth.getSession();
  if (!data.session) throw new Error("You need to sign in again.");
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error || "Request failed.");
  return json as T;
}

/* ------------------------------ customer ------------------------------ */

export async function getMyProfile(): Promise<Customer | null> {
  const id = await userId();
  const { data, error } = await db()
    .from("customers")
    .select("id, full_name, email, phone, company_name, address")
    .eq("auth_user_id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateMyProfile(changes: { full_name: string; phone: string; company_name: string; address: string }) {
  const id = await userId();
  const { error } = await db().from("customers").update(changes).eq("auth_user_id", id);
  if (error) throw error;
}

export async function listMyOrders(): Promise<Order[]> {
  const id = await userId();
  const { data, error } = await db()
    .from("orders")
    .select(
      `id, order_number, order_date, total_amount, payment_status, order_status, delivery_status,
       expected_delivery_date, actual_delivery_date, tracking_number, claimed_by, claimed_at, notes, delivery_address,
       order_items(id, product_name, quantity, unit_price, subtotal),
       order_charges(id, kind, label, amount, sort_order, discount_type, discount_value),
       customers!inner(id, full_name, email, phone, company_name, auth_user_id)`,
    )
    .eq("customers.auth_user_id", id)
    .order("order_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Order[];
}

export async function getMyOrder(orderId: string): Promise<Order | null> {
  const id = await userId();
  const { data, error } = await db()
    .from("orders")
    .select(
      `id, order_number, order_date, total_amount, payment_status, order_status, delivery_status, delivery_address,
       expected_delivery_date, actual_delivery_date, tracking_number, notes, claimed_by, claimed_at,
       order_items(id, product_name, quantity, unit_price, subtotal),
       order_charges(id, kind, label, amount, sort_order, discount_type, discount_value),
       order_status_history(id, status, description, created_at),
       customers!inner(id, full_name, email, phone, company_name, auth_user_id)`,
    )
    .eq("id", orderId)
    .eq("customers.auth_user_id", id)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as Order | null;
}

/* ------------------------------- staff -------------------------------- */

const STAFF_ORDER = `*, customers(id, full_name, email, phone, company_name), order_items(*)`;

export async function listWaitingQuotes(): Promise<Order[]> {
  const { data, error } = await db().from("orders").select(STAFF_ORDER).is("claimed_by", null).not("order_status", "in", "(completed,cancelled)").order("order_date", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Order[];
}

// How many quote requests nobody has picked up yet.
export async function countWaitingQuotes(): Promise<number> {
  const { count, error } = await db().from("orders").select("id", { count: "exact", head: true }).is("claimed_by", null).not("order_status", "in", "(completed,cancelled)");
  if (error) throw error;
  return count ?? 0;
}

export async function listMyClaimedOrders(): Promise<Order[]> {
  const id = await userId();
  const { data, error } = await db().from("orders").select(STAFF_ORDER).eq("claimed_by", id).order("order_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Order[];
}

export async function listAllOrders(): Promise<Order[]> {
  const { data, error } = await db().from("orders").select(STAFF_ORDER).order("order_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Order[];
}

export async function getStaffOrder(orderId: string): Promise<Order | null> {
  const { data, error } = await db()
    .from("orders")
    .select(`${STAFF_ORDER}, order_charges(id, kind, label, amount, sort_order, discount_type, discount_value), order_status_history(id, status, description, created_at)`)
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw error;
  return data as Order | null;
}

export async function claimQuote(orderId: string) {
  const { error } = await db().rpc("claim_quote", { target_order_id: orderId });
  if (error) throw error;
}
export async function takeOverQuote(orderId: string) {
  const { error } = await db().rpc("take_over_quote", { target_order_id: orderId });
  if (error) throw error;
}
export async function releaseQuote(orderId: string) {
  const { error } = await db().rpc("release_quote", { target_order_id: orderId });
  if (error) throw error;
}

export type OrderChanges = {
  order_status: string;
  payment_status: string;
  delivery_status: string;
  expected_delivery_date: string | null;
  tracking_number: string | null;
  delivery_address: string | null;
  notes: string | null;
};

export async function updateOrder(orderId: string, changes: OrderChanges) {
  const { error } = await db().from("orders").update(changes).eq("id", orderId);
  if (error) throw error;
}

// Only lines whose price actually changed are written, so saving an order
// never disturbs prices (or the total) that nobody touched.
export async function updateItemPrices(items: Pick<OrderItem, "id" | "quantity" | "unit_price">[], prices: Record<string, number | null>) {
  for (const item of items) {
    const unit = prices[item.id] ?? null;
    if (unit === item.unit_price) continue;
    const { error } = await db()
      .from("order_items")
      .update({ unit_price: unit, subtotal: unit == null ? null : Math.round(unit * item.quantity * 100) / 100 })
      .eq("id", item.id);
    if (error) throw error;
  }
}

export type ChargeInput = Pick<OrderCharge, "kind" | "label" | "amount"> & { discount_type?: "fixed" | "percent"; discount_value?: number };

// Replaces the order's charges with exactly this list. The database adds
// them (with the line prices) into the order total.
export async function saveCharges(orderId: string, charges: ChargeInput[]) {
  const uid = await userId();
  const { error: delError } = await db().from("order_charges").delete().eq("order_id", orderId);
  if (delError) throw delError;
  if (charges.length === 0) return;
  const { error } = await db().from("order_charges").insert(
    charges.map((c, i) => ({
      order_id: orderId, kind: c.kind, label: c.label.trim(), sort_order: i, created_by: uid,
      // A discount's amount is worked out by the database from its type and value.
      amount: c.kind === "discount" ? 0 : c.amount,
      discount_type: c.kind === "discount" ? c.discount_type : null,
      discount_value: c.kind === "discount" ? c.discount_value : null,
    })),
  );
  if (error) throw error;
}

export async function listStaff(): Promise<StaffMember[]> {
  const { data, error } = await db().rpc("list_staff");
  if (error) throw error;
  return (data ?? []) as StaffMember[];
}
// Set a quantity of 0 to remove the line. The database decides who may edit.
export async function editOrderItem(itemId: string, quantity: number) {
  const { error } = await db().rpc("edit_order_item", { target_item_id: itemId, new_quantity: quantity });
  if (error) throw error;
}

export async function getOrderStaffNames(orderId: string): Promise<StaffName[]> {
  const { data, error } = await db().rpc("order_staff_names", { target_order_id: orderId });
  if (error) return [];
  return (data ?? []) as StaffName[];
}

export async function setStaffDisplayName(userId: string, name: string) {
  const { error } = await db().rpc("set_staff_display_name", { target_user_id: userId, new_name: name });
  if (error) throw error;
}

export const inviteAgent = (email: string, full_name: string) => callEdgeFunction("create-agent", { email, full_name });
export const manageAgent = (action: "promote" | "demote" | "deactivate" | "reactivate" | "reset_mfa", user_id: string, reassign_to?: string) =>
  callEdgeFunction<{ ok: boolean; orders_moved?: number }>("manage-agent", { action, user_id, reassign_to });

/* ---------------------------- notifications --------------------------- */

export async function listNotifications(limit = 20): Promise<AppNotification[]> {
  const { data, error } = await db()
    .from("notifications")
    .select("id, type, order_id, title, body, read_at, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as AppNotification[];
}

export async function countUnread(): Promise<number> {
  const { count, error } = await db().from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  if (error) throw error;
  return count ?? 0;
}

export async function markRead(id: string) {
  const { error } = await db().from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
}

export async function markAllRead() {
  const { error } = await db().from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (error) throw error;
}

export function subscribeNotifications(uid: string, onInsert: () => void) {
  const channel = db()
    .channel(`notifications-${uid}-${Math.random().toString(36).slice(2, 8)}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_user_id=eq.${uid}` }, onInsert)
    .subscribe();
  return () => { db().removeChannel(channel); };
}

/* -------------------------------- chat -------------------------------- */

const CLOUD_NAME = "wztfczca";
const UPLOAD_PRESET = "Barnypreset";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/avif", "application/pdf"];

export async function uploadToCloudinary(file: File, folder: string) {
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error("Please attach an image (JPG, PNG, WebP, GIF) or a PDF.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("That file is larger than 10 MB.");
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", UPLOAD_PRESET);
  form.append("folder", folder);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, { method: "POST", body: form });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || "Upload failed.");
  return { url: json.secure_url as string, publicId: json.public_id as string };
}

export async function deleteCloudinaryAsset(publicId: string | null | undefined) {
  if (!publicId) return;
  try { await callEdgeFunction("delete-cloudinary-asset", { public_id: publicId }); } catch { /* best-effort cleanup */ }
}

export async function listMessages(orderId: string): Promise<Message[]> {
  const { data, error } = await db()
    .from("order_messages")
    .select("id, sender_id, sender_role, body, attachment_url, attachment_name, created_at, kind, quote_id")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function sendMessage(orderId: string, body: string, file: File | null): Promise<Message> {
  const uid = await userId();
  let attachment_url: string | null = null;
  let attachment_name: string | null = null;
  if (file) {
    const up = await uploadToCloudinary(file, `barny/chat/${orderId}`);
    attachment_url = up.url;
    attachment_name = file.name.slice(0, 200);
  }
  // sender_role is set by the database; the value here is ignored.
  const { data, error } = await db()
    .from("order_messages")
    .insert({ order_id: orderId, sender_id: uid, sender_role: "customer", body, attachment_url, attachment_name })
    .select("id, sender_id, sender_role, body, attachment_url, attachment_name, created_at, kind, quote_id")
    .single();
  if (error) throw error;
  return data as Message;
}

export function subscribeMessages(orderId: string, onInsert: (m: Message) => void) {
  const channel = db()
    .channel(`order-messages-${orderId}-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "order_messages", filter: `order_id=eq.${orderId}` },
      (payload) => onInsert(payload.new as Message),
    )
    .subscribe();
  return () => { db().removeChannel(channel); };
}

/* ------------------------- catalogue management ------------------------ */

const slugify = (text: string) => text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "item";

export async function revalidateCatalogue() {
  const { data } = await db().auth.getSession();
  if (!data.session) return;
  try {
    await fetch("/api/revalidate", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` } });
  } catch { /* storefront still refreshes within a minute */ }
}

export async function listCategoriesAdmin(): Promise<AdminCategory[]> {
  const { data, error } = await db().from("product_categories").select("id, name, slug, sort_order, description").order("sort_order");
  if (error) throw error;
  return (data ?? []) as AdminCategory[];
}

export async function saveCategory(input: { id?: string; name: string; sort_order: number; description: string }) {
  const uid = await userId();
  const row = { name: input.name.trim(), sort_order: input.sort_order, description: input.description.trim() || null };
  const { error } = input.id
    ? await db().from("product_categories").update(row).eq("id", input.id)
    : await db().from("product_categories").insert({ ...row, slug: `${slugify(input.name)}-${Date.now().toString(36)}`, created_by: uid });
  if (error) throw error;
  await revalidateCatalogue();
}

export async function deleteCategory(id: string) {
  const { error } = await db().from("product_categories").delete().eq("id", id);
  if (error) throw error;
  await revalidateCatalogue();
}

export async function listProductsAdmin(): Promise<AdminProduct[]> {
  const { data, error } = await db().from("products").select("*, product_categories(name)").order("category_id").order("sort_order");
  if (error) throw error;
  return (data ?? []) as AdminProduct[];
}

export type ProductInput = Omit<AdminProduct, "id" | "slug" | "product_categories"> & { id?: string };

export async function saveProduct(input: ProductInput) {
  const uid = await userId();
  const { id, ...fields } = input;
  const clean = {
    ...fields,
    name: fields.name.trim(),
    description: fields.description.trim(),
    short_description: fields.short_description?.trim() || null,
    seo_title: fields.seo_title?.trim() || null,
    seo_description: fields.seo_description?.trim() || null,
    specs: fields.specs.filter((s) => s.label.trim() && s.value.trim()),
    updated_by: uid,
  };
  const { error } = id
    ? await db().from("products").update(clean).eq("id", id)
    : await db().from("products").insert({ ...clean, slug: `${slugify(fields.name)}-${Date.now().toString(36)}`, created_by: uid });
  if (error) throw error;
  await revalidateCatalogue();
}

export async function deleteProduct(id: string) {
  const { error } = await db().from("products").delete().eq("id", id);
  if (error) throw error;
  await revalidateCatalogue();
}

/* ------------------------------- payments ------------------------------- */

// The account details are only returned when the order's price is final and unpaid.
export async function getPaymentDetails(orderId: string): Promise<PaymentDetails | null> {
  const { data, error } = await db().rpc("get_payment_details", { target_order_id: orderId });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return row ? ({ ...row, amount: Number(row.amount) } as PaymentDetails) : null;
}

export async function listOrderPayments(orderId: string): Promise<OrderPayment[]> {
  const { data, error } = await db()
    .from("order_payments")
    .select("id, order_id, amount, proof_url, proof_name, note, status, submitted_at, reviewed_at, review_note")
    .eq("order_id", orderId)
    .order("submitted_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((p) => ({ ...p, amount: Number(p.amount) })) as OrderPayment[];
}

export async function submitPayment(orderId: string, proof: File | null, note: string) {
  let proofUrl: string | null = null;
  let proofName: string | null = null;
  if (proof) {
    const up = await uploadToCloudinary(proof, `barny/payments/${orderId}`);
    proofUrl = up.url;
    proofName = proof.name.slice(0, 200);
  }
  const { error } = await db().rpc("submit_payment", { target_order_id: orderId, proof_url: proofUrl, proof_name: proofName, payer_note: note });
  if (error) throw error;
}

export async function reviewPayment(paymentId: string, approve: boolean, reason: string) {
  const { error } = await db().rpc("review_payment", { target_payment_id: paymentId, approve, reason });
  if (error) throw error;
}

export async function getPaymentSettings(): Promise<PaymentSettings | null> {
  const { data, error } = await db().from("payment_settings").select("bank_name, account_name, account_number, instructions").maybeSingle();
  if (error) throw error;
  return data;
}

export async function savePaymentSettings(s: PaymentSettings) {
  const uid = await userId();
  const { error } = await db().from("payment_settings").upsert({
    id: true,
    bank_name: s.bank_name.trim(),
    account_name: s.account_name.trim(),
    account_number: s.account_number.replace(/\s/g, ""),
    instructions: s.instructions?.trim() || null,
    updated_at: new Date().toISOString(),
    updated_by: uid,
  });
  if (error) throw error;
}

/* -------------------------------- quotes -------------------------------- */

export async function listQuotes(orderId: string): Promise<Quote[]> {
  const { data, error } = await db()
    .from("order_quotes")
    .select("id, order_id, version, status, total, snapshot, valid_until, note, created_at, accepted_at")
    .eq("order_id", orderId)
    .order("version", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((q) => ({ ...q, total: Number(q.total) })) as unknown as Quote[];
}

export async function sendQuote(orderId: string, validDays: number, note: string) {
  const { error } = await db().rpc("send_quote", { target_order_id: orderId, valid_days: validDays, quote_note: note });
  if (error) throw error;
}

export async function acceptQuote(quoteId: string) {
  const { error } = await db().rpc("accept_quote", { target_quote_id: quoteId });
  if (error) throw error;
}

/* ------------------------- dashboard and audit log ------------------------- */

export async function getDashboard(days: number): Promise<Dashboard> {
  const { data, error } = await db().rpc("admin_dashboard", { period_days: days });
  if (error) throw error;
  return data as Dashboard;
}

export async function listAudit(search: string, beforeId?: number): Promise<AuditEntry[]> {
  const { data, error } = await db().rpc("list_audit", { row_limit: 100, search: search || null, before_id: beforeId ?? null });
  if (error) throw error;
  return (data ?? []) as AuditEntry[];
}

// Super admin: give an order to a chosen team member. Works for a request on
// the waiting list and for moving an order from one agent to another.
export async function listAssignableStaff() {
  const { data, error } = await db().rpc("assignable_staff");
  if (error) throw error;
  return (data ?? []) as { user_id: string; display_name: string | null; email: string; role: "agent" | "super_admin"; open_orders: number }[];
}
export async function assignOrder(orderId: string, userId: string) {
  const { error } = await db().rpc("assign_order", { target_order_id: orderId, assign_to: userId });
  if (error) throw error;
}

/* ---------------------------- address book ---------------------------- */

const ADDRESS_COLUMNS = "id, recipient_name, phone, extra_phone, state, city, address, is_default";
type AddressRow = Omit<import("@/lib/addresses").SavedAddress, "extra_phone"> & { extra_phone: string | null };

export async function listMyAddresses(): Promise<import("@/lib/addresses").SavedAddress[]> {
  const { data, error } = await db().from("customer_addresses").select(ADDRESS_COLUMNS).order("is_default", { ascending: false }).order("created_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as AddressRow[]).map((a) => ({ ...a, extra_phone: a.extra_phone ?? "" }));
}

export async function saveAddress(fields: import("@/lib/addresses").AddressFields, options: { id?: string; makeDefault?: boolean } = {}) {
  const row = {
    recipient_name: fields.recipient_name.trim(), phone: fields.phone.trim(), extra_phone: fields.extra_phone.trim() || null,
    state: fields.state, city: fields.city.trim(), address: fields.address.trim(),
    ...(options.makeDefault ? { is_default: true } : {}),
  };
  if (options.id) {
    const { error } = await db().from("customer_addresses").update(row).eq("id", options.id);
    if (error) throw error;
    return options.id;
  }
  const { data: customer, error: cErr } = await db().rpc("my_customer_id");
  if (cErr || !customer) throw cErr ?? new Error("Customer profile not found");
  const { data, error } = await db().from("customer_addresses").insert({ ...row, customer_id: customer }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function deleteAddress(id: string) {
  const { error } = await db().from("customer_addresses").delete().eq("id", id);
  if (error) throw error;
}
export async function makeDefaultAddress(id: string) {
  const { error } = await db().from("customer_addresses").update({ is_default: true }).eq("id", id);
  if (error) throw error;
}
export async function setOrderAddress(orderId: string, address: string) {
  const { error } = await db().rpc("set_order_address", { target_order_id: orderId, new_address: address });
  if (error) throw error;
}

/* ------------------------- corporate enquiries ------------------------- */

export type Enquiry = {
  id: string; reference: string; organisation: string; contact_name: string; email: string; phone: string;
  organisation_type: string | null; category: string | null; description: string; quantity: string | null;
  delivery_date: string | null; budget: string | null; attachment_path: string | null; attachment_name: string | null;
  status: "new" | "in_progress" | "quoted" | "won" | "closed"; assigned_to: string | null; staff_notes: string; created_at: string;
};

export async function listEnquiries(): Promise<Enquiry[]> {
  const { data, error } = await db()
    .from("enquiries")
    .select("id, reference, organisation, contact_name, email, phone, organisation_type, category, description, quantity, delivery_date, budget, attachment_path, attachment_name, status, assigned_to, staff_notes, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as Enquiry[];
}

export async function countNewEnquiries(): Promise<number> {
  const { count, error } = await db().from("enquiries").select("id", { count: "exact", head: true }).eq("status", "new").is("assigned_to", null);
  if (error) throw error;
  return count ?? 0;
}

export async function updateEnquiry(id: string, changes: Partial<Pick<Enquiry, "status" | "assigned_to" | "staff_notes">>) {
  const { data, error } = await db().from("enquiries").update(changes).eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("This enquiry has been taken by someone else. Refresh the list.");
}

// Claiming only succeeds while nobody else holds the enquiry.
export async function claimEnquiry(id: string) {
  const me = await userId();
  const { data, error } = await db().from("enquiries").update({ assigned_to: me, status: "in_progress" }).eq("id", id).is("assigned_to", null).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("This enquiry has already been claimed.");
}

// A link to the attached file that stops working after a few minutes.
export async function enquiryFileUrl(path: string, name: string) {
  const { data, error } = await db().storage.from("enquiry-files").createSignedUrl(path, 300, { download: name });
  if (error) throw error;
  return data.signedUrl;
}
