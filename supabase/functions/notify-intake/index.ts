// Emails a new website inquiry to the address in public.notification_settings.
// Called by the intake_notify database trigger with { id } only. It is safe to
// leave public: it emails only a real inquiry, only once, and only within
// 15 minutes of submission.
// Needs one secret: RESEND_API_KEY (resend.com). Optional: NOTIFY_FROM, once a
// sending domain is verified in Resend (until then, onboarding@resend.dev can
// send only to the email address the Resend account was created with).
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ??
  JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default;

const AREA: Record<string, string> = {
  corporate: 'Corporate & startup', constitutional: 'Constitutional law', contracts: 'Contracts', general: 'General practice',
  ai_governance: 'AI governance for a firm', other: 'Other',
};
const TIMELINE: Record<string, string> = {
  urgent: 'Urgent (days)', weeks: 'Within a few weeks', months: 'Within a few months', exploring: 'Just exploring',
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  let id: unknown;
  try { ({ id } = await req.json()); } catch { return new Response('bad request', { status: 400 }); }
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return new Response('bad request', { status: 400 });

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  // Claim the inquiry: only one that is new, recent and not yet emailed.
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data: rows, error } = await db.from('intake_submissions')
    .update({ notified_at: new Date().toISOString() })
    .eq('id', id).is('notified_at', null).gte('created_at', since)
    .select('*');
  if (error) return new Response(error.message, { status: 500 });
  if (!rows?.length) return new Response('nothing to send');
  const r = rows[0];

  const { data: settings } = await db.from('notification_settings').select('notify_email').eq('id', 1).single();
  if (!settings?.notify_email) return new Response('no recipient configured', { status: 500 });

  const fields: [string, string | null][] = [
    ['Name', r.full_name], ['Email', r.email], ['Phone', r.phone],
    ['Contacting as', r.client_type === 'business' ? `Business${r.organization ? `: ${r.organization}` : ''}` : 'Individual'],
    ['State', r.jurisdiction], ['Type of matter', AREA[r.practice_area] ?? r.practice_area],
    ['Timeline', r.timeline ? TIMELINE[r.timeline] ?? r.timeline : null],
    ['Other parties (conflict check)', r.other_parties], ['Heard about me', r.referral_source],
    ['Summary', r.summary],
  ];
  const shown = fields.filter(([, v]) => v);
  const text = `New website inquiry\n\n${shown.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nNot yet a client: run a conflict check before discussing details.\nReply to this email to answer ${r.full_name} directly.`;
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#18202c">
<h2 style="font-family:Georgia,serif;font-weight:500">New website inquiry</h2>
<table cellpadding="6" style="border-collapse:collapse">${shown.map(([k, v]) =>
    `<tr><td style="color:#6b7280;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="white-space:pre-wrap">${esc(String(v))}</td></tr>`).join('')}</table>
<p style="color:#6b7280;font-size:13px">Not yet a client: run a conflict check before discussing details. Reply to this email to answer ${esc(r.full_name)} directly.</p></div>`;

  const apiKey = (Deno.env.get('RESEND_API_KEY') ?? '').trim().replace(/^["']|["']$/g, '');
  if (!apiKey || !apiKey.startsWith('re_')) {
    await db.from('intake_submissions').update({ notified_at: null }).eq('id', r.id);
    return new Response(apiKey ? `RESEND_API_KEY is set but does not look like a Resend key (length ${apiKey.length})` : 'RESEND_API_KEY is not set', { status: 500 });
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('NOTIFY_FROM') ?? 'Website Inquiries <onboarding@resend.dev>',
      to: [settings.notify_email],
      reply_to: r.email,
      subject: `New inquiry: ${r.full_name} (${AREA[r.practice_area] ?? r.practice_area})`,
      text, html,
    }),
  });
  if (!res.ok) {
    // Leave it unclaimed so the failure is visible (notified_at stays empty).
    await db.from('intake_submissions').update({ notified_at: null }).eq('id', r.id);
    return new Response(`email failed: ${await res.text()}`, { status: 502 });
  }
  return new Response('sent');
});
