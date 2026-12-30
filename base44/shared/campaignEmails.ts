import { sendLoggedEmail } from './messageLog.ts';

const SITE = 'https://service.workies.co.il';
const WAZE = `https://waze.com/ul?q=${encodeURIComponent('אליהו נאוי 24 באר שבע')}&navigate=yes`;

// Campaign pages that can email their registrants. page_type is the default until an admin changes it.
export const EMAIL_CAMPAIGNS = {
  office: { entity: 'DailyOfficeLead', page_type: 'sponsored', title: 'התנסות במשרד יומי', path: '/daily-office' },
  podcast: { entity: 'PodcastLead', page_type: 'sponsored', title: 'התנסות באולפן הפודקאסט', path: '/podcast' },
  workies_ai: { entity: 'WorkiesAILead', page_type: 'event', title: 'Workies AI | עמוד נחיתה עם Claude', path: '/workies-ai' },
  hr_meetup: { entity: 'HRMeetupLead', page_type: 'event', title: 'HR מחוץ לשגרה', path: '/hr-meetup' },
  claude_marketing: { entity: 'ClaudeMarketingLead', page_type: 'event', title: 'שיווק עם Claude', path: '/claude-marketing', confirmation_template: 'ClaudeConfirmation', reminder_template: 'ClaudeReminder', waitlist_template: 'ClaudeWaitlist', capacity: 25, hourly_cap: 100,
    // The same workshop again. Opens only when Nadav presses the button in Hunter (shared/waitlist.ts), and only with min_waiting people for it.
    second: { event_date: '2026-12-28', event_time: '17:00–18:30', last_day: '2026-12-27', min_waiting: 10, template: 'ClaudeSecondDate' } },
  // Meeting 3 (6.1.2027): one date, its own registrants, the same emails.
  claude_marketing_3: { entity: 'ClaudeMeeting3Lead', page_type: 'event', title: 'שיווק עם Claude #3', path: '/claude-marketing-3', confirmation_template: 'ClaudeConfirmation', reminder_template: 'ClaudeReminder', waitlist_template: 'ClaudeWaitlist', capacity: 25, hourly_cap: 100 },
};

// slot 1 = the second date of a campaign that has one.
export async function campaignSettings(base44, campaign, slot = 0) {
  const def = EMAIL_CAMPAIGNS[campaign];
  if (!def) return null;
  const { items } = await base44.asServiceRole.entities.CampaignValidity.filter({ campaign }, { sort: '-created_date', limit: 1 });
  const s = items[0] || {};
  const date = slot && def.second ? def.second : s;
  return {
    campaign, ...def, slot: slot && def.second ? 1 : 0, second_opened: !!(def.second && s.second_opened_at),
    page_type: s.page_type || def.page_type,
    confirmation: s.confirmation_email_enabled !== false,
    reminders: s.reminders_enabled !== false,
    event_name: s.event_name || def.title,
    event_date: date.event_date || '',
    event_time: date.event_time || '',
    event_location: s.event_location || 'WORKIES, אליהו נאווי 24, באר שבע',
    event_program: s.event_program || '',
    url: SITE + def.path,
  };
}

export function hebrewDate(date) {
  if (!date) return '';
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Jerusalem' });
}

export function eventVariables(s, name) {
  return {
    first_name: String(name || '').trim().split(' ')[0] || 'שלום',
    event_name: s.event_name, event_date: hebrewDate(s.event_date) || 'יעודכן בהמשך',
    event_time: s.event_time || 'יעודכן בהמשך', event_location: s.event_location,
    event_program: s.event_program || 'התוכנית המלאה מופיעה בעמוד האירוע.', page_url: s.url, campaign_title: s.title,
  };
}

// Calendar entry for campaigns whose hours are a clear range ("17:00–18:30").
export function calendarOf(s) {
  const [start, end] = String(s.event_time).match(/\d{1,2}:\d{2}/g) || [];
  if (!s.event_date || !start || !end) return null;
  const pad = (t) => t.padStart(5, '0');
  return { name: s.event_name, date: s.event_date, start: pad(start), end: pad(end), location: s.event_location, url: s.url, slot: s.slot };
}

// Extra variables for campaigns with their own emails: the personal page holds the calendar buttons, so a save is recorded.
export function personalVariables(s, lead, days) {
  const when = { 3: ['עוד 3 ימים', 'עוד 3 ימים נפגשים'], 1: ['מחר', 'מחר נפגשים'], 0: ['היום', 'היום נפגשים'] }[days] || ['תזכורת', 'נפגשים בקרוב'];
  return {
    ...eventVariables(s, lead.name),
    rsvp_url: `${SITE}/rsvp?c=${s.campaign}&t=${lead.rsvp_token}`, waze_url: WAZE, download_url: 'https://claude.com/download',
    calendar_note: lead.calendar_saved ? 'המפגש כבר שמור אצלכם ביומן. כל הפרטים נמצאים בעמוד האישי.' : 'עוד לא שמרתם את המפגש ביומן. זו לחיצה אחת, וככה לא מפספסים.',
    calendar_button: lead.calendar_saved ? 'לעמוד האישי שלי' : 'שמירה ביומן',
    when_text: when[0], headline: when[1],
  };
}

// Anti-relay limits for the public lead form: one confirmation per address per campaign per 30 days,
// and at most HOURLY_CAP confirmations per campaign per hour.
const HOURLY_CAP = 30;
async function confirmationAllowed(base44, key, email, cap = HOURLY_CAP) {
  const log = base44.asServiceRole.entities.NotificationLog;
  const since = (ms) => new Date(Date.now() - ms).toISOString();
  const [mine, recent] = await Promise.all([
    log.filter({ notification_key: key, recipient_email: email, created_date: { $gte: since(30 * 864e5) } }, { limit: 1 }),
    log.filter({ notification_key: key, created_date: { $gte: since(36e5) } }, { limit: cap }),
  ]);
  return !(mine.items || mine).length && (recent.items || recent).length < cap;
}

// Registration confirmation (event) or details-received confirmation (sponsored campaign).
export async function sendLeadConfirmation(base44, campaign, lead) {
  const { name, email } = lead;
  const s = await campaignSettings(base44, campaign, lead.slot || 0);
  if (!s || !s.confirmation || !['event', 'sponsored'].includes(s.page_type)) return null;
  const isEvent = s.page_type === 'event';
  const waiting = !!(lead.waitlisted && s.waitlist_template);
  const template_name = waiting ? s.waitlist_template : !isEvent ? 'LeadReceived' : campaign === 'hr_meetup' ? 'HRMeetupConfirmation' : s.confirmation_template || 'EventConfirmation';
  const key = `${waiting ? 'event_waitlist' : isEvent ? 'event_confirmation' : 'lead_received'}_${campaign}`;
  if (!await confirmationAllowed(base44, key, email, s.hourly_cap)) return { success: false, reason: 'rate_limited', message: 'confirmation skipped: send limit reached' };
  return sendLoggedEmail(base44, {
    source: campaign === 'hr_meetup' ? 'hr_meetup' : 'leads',
    key,
    to: email, template_name, category: 'transactional', from_name: 'Workies',
    variables: s.confirmation_template ? personalVariables(s, lead) : eventVariables(s, name),
  });
}