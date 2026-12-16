// "Add to my calendar" for a confirmed booking: Google, Outlook, or a file for Apple and any other calendar app.
const TZ = "Asia/Jerusalem";
const compact = (date, time) => `${date.replace(/-/g, "")}T${time.replace(":", "")}00`;
const offset = (date, time) => new Intl.DateTimeFormat("en", { timeZone: TZ, timeZoneName: "longOffset" })
  .formatToParts(new Date(`${date}T${time}:00Z`)).find((p) => p.type === "timeZoneName").value.slice(3) || "+02:00";
const iso = (date, time) => `${date}T${time}:00${offset(date, time)}`;

const titleOf = (b) => (b.title ? `${b.title} · ${b.space_name}` : `${b.space_name} · Workies`);
const details = (b) => `הזמנה ${b.booking_number}. לשינוי או ביטול: https://service.workies.co.il/room-booking`;
const location = (b) => `Workies · ${b.space_name}`;

export const googleUrl = (b) => `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: "TEMPLATE", text: titleOf(b), dates: `${compact(b.date, b.start)}/${compact(b.date, b.end)}`, ctz: TZ, details: details(b), location: location(b),
})}`;

export const outlookUrl = (b) => `https://outlook.live.com/calendar/0/action/compose?${new URLSearchParams({
  subject: titleOf(b), startdt: iso(b.date, b.start), enddt: iso(b.date, b.end), body: details(b), location: location(b), path: "/calendar/action/compose", rru: "addevent",
})}`;

const esc = (s) => String(s).replace(/[\\;,]/g, (c) => `\\${c}`);
export function downloadIcs(b) {
  const text = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Workies//Room Booking//HE", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${b.booking_number}@service.workies.co.il`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART;TZID=${TZ}:${compact(b.date, b.start)}`, `DTEND;TZID=${TZ}:${compact(b.date, b.end)}`,
    `SUMMARY:${esc(titleOf(b))}`, `LOCATION:${esc(location(b))}`, `DESCRIPTION:${esc(details(b))}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "workies-booking.ics" });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}