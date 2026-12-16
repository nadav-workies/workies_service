// Calendar invite (.ics) for a room booking, in Israel time. Any calendar app opens it: Google, Outlook, Apple.
const esc = (s) => String(s || '').replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
const stamp = (date, time) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;

export function bookingIcs({ booking_number, space_name, title, date, start, end }) {
  const text = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Workies//Room Booking//HE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${booking_number}@service.workies.co.il`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART;TZID=Asia/Jerusalem:${stamp(date, start)}`,
    `DTEND;TZID=Asia/Jerusalem:${stamp(date, end)}`,
    `SUMMARY:${esc(title ? `${title} · ${space_name}` : `${space_name} · Workies`)}`,
    `LOCATION:${esc(`Workies · ${space_name}`)}`,
    `DESCRIPTION:${esc(`הזמנה ${booking_number}. לשינוי או ביטול: https://service.workies.co.il/room-booking`)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:תזכורת', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return { filename: 'workies-booking.ics', content: btoa(String.fromCharCode(...new TextEncoder().encode(text))) };
}