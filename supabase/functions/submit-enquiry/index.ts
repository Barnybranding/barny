// Public: receives the "Request a corporate quote" form. Visitors have no
// account, so this function is the gatekeeper: it checks the Cloudflare bot
// token, limits repeat sending, validates every field and any attached file,
// and only then writes the enquiry with the service role.
//
// Deploy with --no-verify-jwt. Needs the secret TURNSTILE_SECRET; without it
// every submission is refused.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TURNSTILE_SECRET = Deno.env.get('TURNSTILE_SECRET');

const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
const PER_SENDER_PER_HOUR = 5;
const TOTAL_PER_DAY = 200;

const sha256 = async (v: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const retry = 'We could not send your request. Please call or email us instead.';

  try {
    if (Number(req.headers.get('content-length') || 0) > MAX_FILE + 100_000) {
      return json({ error: 'The attached file is larger than 10 MB.' }, 413);
    }
    const form = await req.formData();
    const field = (name: string, max: number) => String(form.get(name) ?? '').trim().slice(0, max);

    if (!TURNSTILE_SECRET) {
      console.error('TURNSTILE_SECRET is not set');
      return json({ error: retry }, 503);
    }
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    const check = new FormData();
    check.append('secret', TURNSTILE_SECRET);
    check.append('response', field('captcha', 4000));
    if (ip) check.append('remoteip', ip);
    const verdict = await (await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: check })).json();
    if (!verdict.success) return json({ error: "The security check didn't pass. Please try again." }, 400);

    const row = {
      organisation: field('organisation', 160),
      contact_name: field('contact_name', 120),
      email: field('email', 200).toLowerCase(),
      phone: field('phone', 30),
      organisation_type: field('organisation_type', 60) || null,
      category: field('category', 80) || null,
      description: field('description', 4000),
      quantity: field('quantity', 200) || null,
      delivery_date: field('delivery_date', 10) || null,
      budget: field('budget', 100) || null,
    };
    if (!row.organisation || !row.contact_name) return json({ error: 'Tell us your organisation and your name.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) return json({ error: 'Enter a valid email address.' }, 400);
    if (row.phone.replace(/\D/g, '').length < 7) return json({ error: 'Enter a phone number we can reach you on.' }, 400);
    if (row.description.length < 10) return json({ error: 'Tell us a little more about the project.' }, 400);
    if (row.delivery_date && (!/^\d{4}-\d{2}-\d{2}$/.test(row.delivery_date) || Number.isNaN(Date.parse(row.delivery_date)))) {
      return json({ error: 'Enter a valid delivery date.' }, 400);
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const source_hash = await sha256(`${ip}|${SERVICE_ROLE_KEY}`);
    const since = (ms: number) => new Date(Date.now() - ms).toISOString();
    const [mine, everyone] = await Promise.all([
      admin.from('enquiries').select('id', { count: 'exact', head: true }).eq('source_hash', source_hash).gte('created_at', since(3_600_000)),
      admin.from('enquiries').select('id', { count: 'exact', head: true }).gte('created_at', since(86_400_000)),
    ]);
    if (mine.error || everyone.error) throw mine.error ?? everyone.error;
    if ((mine.count ?? 0) >= PER_SENDER_PER_HOUR || (everyone.count ?? 0) >= TOTAL_PER_DAY) {
      return json({ error: 'Too many requests have been sent. Please try again later, or call us.' }, 429);
    }

    let attachment_path: string | null = null;
    let attachment_name: string | null = null;
    const file = form.get('file');
    if (file instanceof File && file.size > 0) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
      if (!FILE_TYPES[ext]) return json({ error: 'Attach a PDF, image, Word, Excel or PowerPoint file.' }, 400);
      if (file.size > MAX_FILE) return json({ error: 'The attached file is larger than 10 MB.' }, 413);
      attachment_path = `${crypto.randomUUID()}.${ext}`;
      attachment_name = file.name.slice(-120);
      const upload = await admin.storage.from('enquiry-files').upload(attachment_path, file, { contentType: FILE_TYPES[ext] });
      if (upload.error) throw upload.error;
    }

    const { data, error } = await admin
      .from('enquiries')
      .insert({ ...row, attachment_path, attachment_name, source_hash })
      .select('reference')
      .single();
    if (error) {
      if (attachment_path) await admin.storage.from('enquiry-files').remove([attachment_path]);
      throw error;
    }
    return json({ ok: true, reference: data.reference });
  } catch (err) {
    console.error(err);
    return json({ error: retry }, 500);
  }
});
