// Public booking link: building it for sharing and embedding, and reading it on the /book page.
export const BOOK_ORIGIN = "https://service.workies.co.il";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[03]0$/;
const DURATIONS = [60, 90, 120, 180, 240, 300, 360, 480, 600];
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

export function bookUrl({ spaceId, source, embed, relative } = {}) {
  const p = new URLSearchParams();
  if (spaceId) p.set("space", spaceId);
  if (embed) p.set("embed", "1");
  if (source?.trim()) p.set("utm_source", source.trim());
  const qs = p.toString();
  return `${relative ? "" : BOOK_ORIGIN}/book${qs ? `?${qs}` : ""}`;
}

// The iframe grows with its content: the page reports its height to the hosting site.
export const embedCode = (url) => `<iframe id="workies-book" src="${url.replace(/&/g, "&amp;")}" title="הזמנת חללים Workies" loading="lazy" style="width:100%;min-height:700px;border:0"></iframe>
<script>window.addEventListener("message",function(e){if(e.origin==="${BOOK_ORIGIN}"&&e.data&&e.data.type==="workies-book-height")document.getElementById("workies-book").style.height=e.data.height+"px"});</script>`;

export function bookParams() {
  const q = new URLSearchParams(window.location.search);
  const get = (k) => q.get(k) || "";
  const start = TIME.test(get("start")) ? get("start") : "09:00";
  const mins = TIME.test(get("end")) ? toMin(get("end")) - toMin(start) : 0;
  const utm = {};
  for (const k of ["source", "medium", "campaign"]) if (get(`utm_${k}`)) utm[k] = get(`utm_${k}`).slice(0, 100);
  return {
    spaceId: get("space"), embed: get("embed") === "1", utm,
    when: { date: DATE.test(get("date")) ? get("date") : "", start, minutes: DURATIONS.includes(mins) ? mins : 120, people: Math.max(1, Math.round(Number(get("people"))) || 4) },
  };
}