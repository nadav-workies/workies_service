import { EMAIL_CAMPAIGNS, campaignSettings, personalVariables, hebrewDate } from './campaignEmails.ts';
import { notifyNewLead } from './leadNotify.ts';
import { sendLoggedEmail } from './messageLog.ts';

const OWNER = 'nadav@selfiebiz.co.il';
// Seats are taken by everyone who registered, is relevant, did not cancel and is not waiting.
const ACTIVE = { status: { $ne: 'not_relevant' }, rsvp_status: { $ne: 'not_attending' } };

async function activeLeads(db) {
  const out = [];
  let cursor = null;
  do {
    const page = await db.filter(ACTIVE, { sort: 'created_date', limit: 200, ...(cursor ? { cursor } : {}) });
    out.push(...page.items);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  // Oldest first. Someone who moved to the second date joins its queue when they moved.
  const at = (l) => String((l.slot && l.promoted_at) || l.created_date);
  return out.sort((a, b) => at(a).localeCompare(at(b)));
}

// slot: the date that registration currently goes to (0 = first date, 1 = the second date, once opened).
export async function waitlistState(base44, campaign) {
  const s = await campaignSettings(base44, campaign);
  const leads = await activeLeads(base44.asServiceRole.entities[s.entity]);
  const of = (slot) => {
    const mine = leads.filter((l) => (l.slot || 0) === slot);
    const seats = mine.filter((l) => !l.waitlisted), waiting = mine.filter((l) => l.waitlisted);
    return { seats, waiting, full: waiting.length > 0 || seats.length >= s.capacity };
  };
  const slot = s.second_opened ? 1 : 0;
  return { slot, capacity: s.capacity, opened: s.second_opened, of, ...of(slot) };
}

// Called right after a lead is saved, so two people who register together cannot both take the last seat.
// While anyone is waiting for that date, newcomers join the end of its list.
export async function belongsInWaitlist(base44, campaign, lead) {
  const state = await waitlistState(base44, campaign);
  const { seats, waiting } = state.of(lead.slot || 0);
  return waiting.length > 0 || seats.findIndex((l) => l.id === lead.id) >= state.capacity;
}

// The second date opens once, only by hand (Nadav, from Hunter), and only when at least min_waiting people want it:
// everyone waiting for the first date plus everyone the coordinator already moved to the second date.
export async function openSecondDate(base44, campaign, { manual = false } = {}) {
  if (!manual) return false;
  const { second, capacity } = EMAIL_CAMPAIGNS[campaign];
  if (!second) return false;
  const state = await waitlistState(base44, campaign);
  const wanting = state.waiting.length + state.of(1).seats.length + state.of(1).waiting.length;
  if (state.opened || wanting < second.min_waiting) return false;
  const validity = base44.asServiceRole.entities.CampaignValidity;
  const { items } = await validity.filter({ campaign }, { sort: '-created_date', limit: 1 });
  if (!items[0] || items[0].second_opened_at) return false;
  await validity.update(items[0].id, { second_opened_at: new Date().toISOString(), end_date: second.last_day });

  const s = await campaignSettings(base44, campaign, 1);
  await notifyNewLead(base44, 'שיווק עם Claude · נפתח מועד נוסף', {
    'שם': `${hebrewDate(s.event_date)}, ${s.event_time}`, 'נרשמים למועד הראשון': String(state.seats.length), 'ממתינים': String(state.waiting.length),
  }, [OWNER]);
  // Everyone already waiting gets a personal link to take a seat on the new date.
  const log = base44.asServiceRole.entities.NotificationLog;
  const key = `event_second_date_${campaign}`;
  for (const lead of state.waiting) {
    const sent = await log.filter({ notification_key: key, recipient_email: lead.email, status: 'sent' }, { limit: 1 });
    if ((sent.items || sent).length) continue;
    await sendLoggedEmail(base44, { source: 'leads', key, to: lead.email, template_name: second.template, category: 'transactional', from_name: 'Workies', variables: personalVariables(s, lead) })
      .catch((e) => console.error('second date email failed', lead.id, e.message));
  }
  return true;
}
