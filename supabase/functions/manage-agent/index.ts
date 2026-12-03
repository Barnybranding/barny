// Super-admin-only: promote an agent to super_admin, demote a super_admin back
// to agent, deactivate or reactivate a staff account, or reset someone's
// two-step verification.
//
// Deactivating is reversible: the staff record, name and history are kept, the
// account is blocked from signing in, and their open orders are handed to a
// colleague or released to the waiting list (done by the database function so
// it is one all-or-nothing step).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, json } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const ACTIONS = new Set(['promote', 'demote', 'deactivate', 'reactivate', 'reset_mfa']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) return json({ error: 'Not authenticated' }, 401);

    const { data: isSuper, error: rpcErr } = await userClient.rpc('is_super_admin');
    if (rpcErr || !isSuper) return json({ error: 'Only a super admin can manage agent accounts' }, 403);

    const { action, user_id, reassign_to } = await req.json();
    if (!ACTIONS.has(action) || !user_id) {
      return json({ error: 'action must be promote, demote, deactivate, reactivate or reset_mfa, and user_id is required' }, 400);
    }
    if (user_id === user.id && action !== 'promote') {
      if (action === 'reset_mfa') return json({ error: 'Ask another super admin to reset your two-step verification' }, 400);
      return json({ error: 'You cannot demote or deactivate your own account' }, 400);
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    const { data: target } = await admin.from('admin_users').select('role, active').eq('user_id', user_id).maybeSingle();
    if (!target) return json({ error: 'That user is not a staff member' }, 404);

    if (action === 'deactivate') {
      // The database function moves or releases their open orders and
      // switches them off; it runs as the caller so the audit log names them.
      const { data: moved, error } = await userClient.rpc('deactivate_staff', { target_user_id: user_id, reassign_to: reassign_to || null });
      if (error) return json({ error: error.message }, 400);
      // Block sign-in as well, so no new session can be opened.
      const { error: banErr } = await admin.auth.admin.updateUserById(user_id, { ban_duration: '876000h' });
      if (banErr) return json({ error: 'Deactivated, but sign-in could not be blocked: ' + banErr.message }, 500);
      return json({ ok: true, orders_moved: moved ?? 0 });
    }

    if (action === 'reactivate') {
      const { error } = await userClient.rpc('reactivate_staff', { target_user_id: user_id });
      if (error) return json({ error: error.message }, 400);
      const { error: unbanErr } = await admin.auth.admin.updateUserById(user_id, { ban_duration: 'none' });
      if (unbanErr) return json({ error: 'Reactivated, but sign-in could not be restored: ' + unbanErr.message }, 500);
      return json({ ok: true });
    }

    if (!target.active) return json({ error: 'That account is deactivated. Reactivate it first.' }, 400);

    if (target.role === 'super_admin' && action === 'demote') {
      const { count } = await admin.from('admin_users').select('user_id', { count: 'exact', head: true }).eq('role', 'super_admin').eq('active', true);
      if ((count ?? 0) <= 1) return json({ error: 'At least one super admin must remain' }, 400);
    }

    if (action === 'promote') {
      const { error } = await admin.from('admin_users').update({ role: 'super_admin' }).eq('user_id', user_id);
      if (error) return json({ error: error.message }, 400);
    } else if (action === 'demote') {
      const { error } = await admin.from('admin_users').update({ role: 'agent' }).eq('user_id', user_id);
      if (error) return json({ error: error.message }, 400);
    } else if (action === 'reset_mfa') {
      // Removes their authenticator so they set up a new one at next sign-in.
      const { data: factors, error: listErr } = await admin.auth.admin.mfa.listFactors({ userId: user_id });
      if (listErr) return json({ error: listErr.message }, 400);
      for (const f of factors?.factors ?? []) {
        const { error: delErr } = await admin.auth.admin.mfa.deleteFactor({ userId: user_id, id: f.id });
        if (delErr) return json({ error: delErr.message }, 400);
      }
    }

    return json({ ok: true });
  } catch (err) {
    return json({ error: (err as Error).message || 'Unexpected error' }, 500);
  }
});
