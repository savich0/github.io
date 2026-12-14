// Optional: emails you when a new inquiry arrives.
// Wire it up with a Supabase Database Webhook on INSERT into
// public.intake_submissions (see README). Uses Resend (resend.com) to send.
// Secrets to set:  RESEND_API_KEY, NOTIFY_TO (your inbox),
//                  NOTIFY_FROM (a sender on your verified domain),
//                  WEBHOOK_SECRET (any long random string; add it as the
//                  "x-webhook-secret" header on the webhook).
// Deploy with JWT verification off, since the webhook authenticates with WEBHOOK_SECRET.

const AREA: Record<string, string> = {
  corporate: 'Corporate & startup', contracts: 'Contracts', general: 'General practice',
  ai_governance: 'AI governance', other: 'Other',
};

Deno.serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) {
    return new Response('unauthorized', { status: 401 });
  }
  const { type, record } = await req.json();
  if (type !== 'INSERT' || !record) return new Response('ignored');

  // Deliberately brief: the summary stays in Supabase, not in your inbox.
  const text = [
    `New inquiry from ${record.full_name} (${record.email})`,
    `Matter: ${AREA[record.practice_area] ?? record.practice_area} · ${record.jurisdiction}`,
    record.organization ? `Organization: ${record.organization}` : '',
    record.other_parties ? `Other parties (for conflicts): ${record.other_parties}` : '',
    '',
    'Open the admin panel to read the full inquiry.',
  ].filter(Boolean).join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('NOTIFY_FROM'),
      to: [Deno.env.get('NOTIFY_TO')],
      subject: `New website inquiry: ${record.full_name}`,
      text,
    }),
  });
  return new Response(res.ok ? 'sent' : await res.text(), { status: res.ok ? 200 : 502 });
});
