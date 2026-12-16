// Calendar and navigation links for an event: { name, date: "YYYY-MM-DD", start: "HH:MM", end: "HH:MM", location, url }
const stamp = (date, time) => `${date.replace(/-/g, "")}T${time.replace(":", "")}00`;

export const WAZE_URL = `https://waze.com/ul?q=${encodeURIComponent("אליהו נאוי 24 באר שבע")}&navigate=yes`;

// Calendar file served by the app, so the phone opens it in its own calendar.
export const icsUrl = (campaign, slot) => `/functions/eventIcs?c=${campaign}${slot ? "&s=1" : ""}`;

export const googleCalendarUrl = e => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.name)}&dates=${stamp(e.date, e.start)}/${stamp(e.date, e.end)}&ctz=Asia/Jerusalem&details=${encodeURIComponent(e.url || "")}&location=${encodeURIComponent(e.location)}`;

// The one calendar link that fits this device, plus an alternative.
export function calendarLinks(e, campaign) {
  const ua = navigator.userAgent;
  const google = googleCalendarUrl(e);
  const file = { href: icsUrl(campaign, e.slot) };
  const web = { href: google, target: "_blank", rel: "noopener noreferrer" };
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return { main: file, other: web, otherLabel: "יש לי יומן Google" };
  // Android: straight into the Google Calendar app; without the app it falls back to the website.
  if (/Android/.test(ua)) return {
    main: { href: `intent://${google.slice(8)}#Intent;scheme=https;package=com.google.android.calendar;S.browser_fallback_url=${encodeURIComponent(google)};end` },
    other: file, otherLabel: "יש לי יומן אחר",
  };
  return { main: web, other: file, otherLabel: "יומן Apple / Outlook" };
}
