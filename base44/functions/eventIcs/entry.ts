import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { EMAIL_CAMPAIGNS, campaignSettings, calendarOf } from '../../shared/campaignEmails.ts';

// Public calendar file of an event page (?c=campaign). Served as text/calendar so phones open it in their calendar app.
const esc = (s) => String(s || '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');

// Israel wall-clock time -> UTC stamp, so no time zone block is needed in the file.
function utc(date, time) {
  const guess = new Date(`${date}T${time}:00Z`);
  const local = new Date(`${guess.toLocaleString('sv-SE', { timeZone: 'Asia/Jerusalem' }).replace(' ', 'T')}Z`);
  return new Date(guess.getTime() - (local.getTime() - guess.getTime())).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

export default async function (req) {
  try {
    const campaign = new URL(req.url).searchParams.get('c') || '';
    const slot = new URL(req.url).searchParams.get('s') === '1' ? 1 : 0;
    if (!Object.hasOwn(EMAIL_CAMPAIGNS, campaign)) return new Response('Not found', { status: 404 });
    const e = calendarOf(await campaignSettings(createClientFromRequest(req), campaign, slot));
    if (!e) return new Response('Not found', { status: 404 });
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Workies//Events//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      `UID:${campaign}-${e.date}@service.workies.co.il`, `DTSTAMP:${utc(e.date, e.start)}`,
      `DTSTART:${utc(e.date, e.start)}`, `DTEND:${utc(e.date, e.end)}`,
      `SUMMARY:${esc(e.name)}`, `LOCATION:${esc(e.location)}`, `DESCRIPTION:${esc(e.url)}`,
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:תזכורת', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', '',
    ].join('\r\n');
    return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="workies-event.ics"', 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('event ics failed', error.message);
    return new Response('Error', { status: 500 });
  }
}
