// Calendar and navigation links for an event: { name, date: "YYYY-MM-DD", start: "HH:MM", end: "HH:MM", location, url }
const stamp = (date, time) => `${date.replace(/-/g, "")}T${time.replace(":", "")}00`;
const esc = s => String(s || "").replace(/[\;,]/g, c => `\\${c}`).replace(/\n/g, "\\n");

export const WAZE_URL = `https://waze.com/ul?q=${encodeURIComponent("אליהו נאוי 24 באר שבע")}&navigate=yes`;

export const googleCalendarUrl = e => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.name)}&dates=${stamp(e.date, e.start)}/${stamp(e.date, e.end)}&ctz=Asia/Jerusalem&details=${encodeURIComponent(e.url || "")}&location=${encodeURIComponent(e.location)}`;

export function downloadIcs(e) {
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Workies//Events//HE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${e.date}-${stamp(e.date, e.start)}@service.workies.co.il`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART;TZID=Asia/Jerusalem:${stamp(e.date, e.start)}`, `DTEND;TZID=Asia/Jerusalem:${stamp(e.date, e.end)}`,
    `SUMMARY:${esc(e.name)}`, `LOCATION:${esc(e.location)}`, `DESCRIPTION:${esc(e.url)}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:תזכורת", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "workies-event.ics" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
