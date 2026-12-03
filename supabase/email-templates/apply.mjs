// Applies the built account emails to Supabase Auth.
// Usage: SUPABASE_ACCESS_TOKEN=sbp_... node supabase/email-templates/apply.mjs
import { templates } from './build.mjs';

const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error('Set SUPABASE_ACCESS_TOKEN');

const body = {};
for (const [name, t] of Object.entries(templates)) {
  body[`mailer_templates_${name}_content`] = t.html;
  body[`mailer_subjects_${name}`] = t.subject;
}
const res = await fetch('https://api.supabase.com/v1/projects/yrazvsrgiawfdhsailyj/config/auth', {
  method: 'PATCH',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
console.log(res.ok ? 'Applied' : `Failed: ${res.status} ${await res.text()}`);
