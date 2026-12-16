// Tells Workies Hunter about a registrant so the coordinator sees them under "הזמנות לאירועים".
// Hunter checks the details back with eventRsvp (action "verify"), so nobody else can add people there.
const HUNTER_URL = 'https://workies-lead-pulse.base44.app/functions/claudeRegistrantSync';

export async function syncHunter(campaign, lead) {
  if (campaign !== 'claude_marketing' || !lead?.rsvp_token) return;
  const res = await fetch(HUNTER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({ campaign, token: lead.rsvp_token, name: lead.name, phone: lead.phone, email: lead.email }),
  }).catch((e) => ({ ok: false, status: e.message }));
  if (!res.ok) console.error('hunter sync failed', lead.id, res.status);
  return res.ok;
}
