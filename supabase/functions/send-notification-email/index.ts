// Called by a database trigger on every insert into public.notifications.
// Looks up who the notification is for, builds a branded HTML + plain-text
// email with a button straight to the right order, and sends it via Resend.
// Deployed with --no-verify-jwt (the database calls it without a user
// session) and guarded by a shared secret header.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!;
const FROM_EMAIL = Deno.env.get('NOTIFICATION_FROM_EMAIL') || 'Barny Branding Co. <hello@barny.online>';
const REPLY_TO = Deno.env.get('NOTIFICATION_REPLY_TO') || 'barnybranding@gmail.com';
const WEBHOOK_SECRET = Deno.env.get('NOTIFICATION_WEBHOOK_SECRET');
const SITE_URL = Deno.env.get('SITE_URL') || 'https://www.barny.online';
const ADMIN_URL = Deno.env.get('ADMIN_URL') || 'https://admin.barny.online';

// Addresses used for automated testing never receive real mail; sending to
// them only produces bounces, which hurt the domain's reputation.
const NEVER_EMAIL = /@barnytest\.dev$/i;

const escapeHtml = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const humanize = (v: string) => v.replaceAll('_', ' ').replace(/^\w/, (c) => c.toUpperCase());

type Content = { subject: string; heading: string; intro: string; quote?: string; cta: string; path: string; reason: string };

function describe(
  n: { type: string; title: string; body: string; order_id: string | null },
  ctx: { orderNumber: string | null; isStaff: boolean; customerName: string | null; status: string | null },
): Content {
  const order = ctx.orderNumber ?? 'your order';
  const customerPath = n.order_id ? `/account/orders/${n.order_id}` : '/account';
  const staffPath = n.order_id ? `/admin/orders/${n.order_id}` : '/admin';
  const path = n.type.startsWith('enquiry_') ? '/admin/enquiries' : ctx.isStaff ? staffPath : customerPath;

  switch (n.type) {
    case 'quote_claimed':
      return {
        subject: `Your quote request ${order} is being handled`,
        heading: 'Someone from our team is on your request',
        intro: `A member of the Barny Branding team has picked up your quote request ${order} and will confirm the details and price with you.`,
        cta: 'Open your order and chat', path,
        reason: 'You received this because you sent a quote request to Barny Branding Co.',
      };
    case 'new_message':
      return ctx.isStaff
        ? {
            subject: `New message from ${ctx.customerName ?? 'a customer'} on ${order}`,
            heading: `${ctx.customerName ?? 'A customer'} sent you a message`,
            intro: `There's a new message on ${order}.`,
            quote: n.body, cta: 'Open the conversation', path,
            reason: 'You received this because you are handling this order.',
          }
        : {
            subject: `New reply from Barny Branding on ${order}`,
            heading: 'You have a new reply',
            intro: `Our team replied to your quote request ${order}.`,
            quote: n.body, cta: 'Read the reply and respond', path,
            reason: 'You received this because you have an open order with Barny Branding Co.',
          };
    case 'order_status_changed':
      return {
        subject: `Update on your order ${order}${ctx.status ? `: ${humanize(ctx.status)}` : ''}`,
        heading: 'Your order has been updated',
        intro: ctx.status ? `The status of ${order} is now “${humanize(ctx.status)}”.` : n.body,
        cta: 'See your order', path,
        reason: 'You received this because you have an order with Barny Branding Co.',
      };
    default:
      return {
        subject: n.title || 'An update from Barny Branding Co.',
        heading: n.title || 'An update from Barny Branding Co.',
        intro: n.body,
        cta: 'Open', path,
        reason: 'You received this because of activity on your Barny Branding Co. account.',
      };
  }
}

function render(c: Content) {
  const url = `${c.path.startsWith('/admin') ? ADMIN_URL : SITE_URL}${c.path}`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(c.heading)}</title></head>
<body style="margin:0;padding:0;background:#f4f2f7;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(c.intro).slice(0, 120)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2f7;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Helvetica,Arial,sans-serif;">
  <tr><td style="padding:24px 32px 8px;"><a href="${SITE_URL}" style="text-decoration:none;"><img src="${SITE_URL}/images/logo.jpg" width="130" height="50" alt="Barny Branding Co." style="display:block;border:0;height:50px;width:auto;"></a></td></tr>
  <tr><td style="padding:8px 32px 0;"><div style="height:3px;width:48px;background:#f68b1e;"></div></td></tr>
  <tr><td style="padding:24px 32px 8px;">
    <h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;color:#1d1b22;">${escapeHtml(c.heading)}</h1>
    <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b2833;">${escapeHtml(c.intro)}</p>
    ${c.quote ? `<blockquote style="margin:0 0 16px;padding:12px 16px;border-left:4px solid #4c1d95;background:#f4f2f7;font-size:15px;line-height:1.6;color:#2b2833;">${escapeHtml(c.quote).replaceAll('\n', '<br>')}</blockquote>` : ''}
  </td></tr>
  <tr><td style="padding:8px 32px 24px;"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#f68b1e;border-radius:999px;"><a href="${url}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">${escapeHtml(c.cta)}</a></td></tr></table></td></tr>
  <tr><td style="padding:0 32px 8px;"><p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#6a6474;">If the button doesn't work, copy this link into your browser:<br><a href="${url}" style="color:#4c1d95;word-break:break-all;">${url}</a></p></td></tr>
  <tr><td style="padding:16px 32px 28px;border-top:1px solid #ece9f2;">
    <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#6a6474;">${escapeHtml(c.reason)} You can reply to this email and it will reach our team.</p>
    <p style="margin:0;font-size:13px;line-height:1.6;color:#6a6474;"><strong style="color:#1d1b22;">Barny Branding Co.</strong> &middot; Printing, signage and branded merchandise<br>Call <a href="tel:+2348157008833" style="color:#4c1d95;">0815 700 8833</a> &middot; <a href="mailto:${REPLY_TO}" style="color:#4c1d95;">${REPLY_TO}</a> &middot; <a href="${SITE_URL}" style="color:#4c1d95;">www.barny.online</a></p>
  </td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    c.heading, '', c.intro, c.quote ? `\n“${c.quote}”\n` : '', `${c.cta}: ${url}`, '', c.reason,
    'You can reply to this email and it will reach our team.', '', 'Barny Branding Co. · 0815 700 8833 · www.barny.online',
  ].join('\n');

  return { html, text };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (!WEBHOOK_SECRET || req.headers.get('x-webhook-secret') !== WEBHOOK_SECRET) {
    return json({ error: 'Unauthorized' }, 401);
  }

  try {
    const payload = await req.json();
    const notificationId = payload?.record?.id;
    if (!notificationId) return json({ ok: true, skipped: true });

    // Re-read everything from the database instead of trusting the request body.
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: n } = await admin
      .from('notifications')
      .select('recipient_user_id, type, order_id, title, body')
      .eq('id', notificationId)
      .maybeSingle();
    if (!n?.recipient_user_id) return json({ ok: true, skipped: true });

    const { data: userResp, error } = await admin.auth.admin.getUserById(n.recipient_user_id);
    const to = userResp?.user?.email;
    if (error || !to) return json({ ok: true, skipped: true });
    if (NEVER_EMAIL.test(to)) return json({ ok: true, skipped: 'test address' });

    const [{ data: staff }, orderRes] = await Promise.all([
      admin.from('admin_users').select('user_id, active').eq('user_id', n.recipient_user_id).maybeSingle(),
      n.order_id
        ? admin.from('orders').select('order_number, order_status, customers(full_name)').eq('id', n.order_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    if (staff && staff.active === false) return json({ ok: true, skipped: 'deactivated staff' });
    const order = orderRes.data as { order_number: string; order_status: string; customers: { full_name: string } | null } | null;

    const content = describe(n, {
      orderNumber: order?.order_number ?? null,
      isStaff: Boolean(staff),
      customerName: order?.customers?.full_name || null,
      status: n.type === 'order_status_changed' ? order?.order_status ?? null : null,
    });
    const { html, text } = render(content);

    const send = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM_EMAIL, to, reply_to: REPLY_TO, subject: content.subject, html, text }),
    });

    if (!send.ok) {
      const detail = await send.text();
      console.error('Resend error:', detail);
      return json({ ok: false, error: detail }, 502);
    }
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ error: (err as Error).message || 'Unexpected error' }, 500);
  }
});
