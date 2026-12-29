import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import { workies, todayIL, addDays, toMin, toTime } from "@/lib/guestAio";
import { MEMBER_PATH } from "@/components/guest-mk/MkShell";
import { DOW, MONTHS, dowOf, short, durLabel, durOf, unitPrice, bgOf, rng } from "@/components/guest-mk/mkUtil";

const calIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0F1B2D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
  </svg>
);
const MAX_DAYS = 90;
const pad = (n) => String(n).padStart(2, "0");
const weekStart = (d) => addDays(d, -dowOf(d));

// The hours of a day: AIO's calendar for that date when it is known (holidays), otherwise the regular weekly hours.
export function dayInfo(date, weekly = [], cal = {}) {
  const w = weekly.find((h) => h.day === dowOf(date)) || { open: false, byQuote: false };
  return cal[date] || { date, open: w.open, byQuote: w.byQuote, from: w.from, to: w.to, note: null };
}

// Start and end times offered for a day, on the hour, as in the mockup.
export function hoursFor(day, date) {
  const from = day?.from || "08:00";
  const to = day?.to || "20:00";
  let first = toMin(from);
  if (date === todayIL()) {
    const now = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    first = Math.max(first, Math.ceil(toMin(now) / 60) * 60);
  }
  const starts = [];
  for (let m = first; m + 60 <= toMin(to); m += 60) starts.push(m);
  return { starts, last: toMin(to) };
}

// The months' calendar from AIO, a week at a time, so that holidays AIO closes show as closed.
export function useMonthCalendar(spaceId, month) {
  const first = `${month}-01`;
  const weeks = [];
  for (let d = weekStart(first); d.slice(0, 7) <= month; d = addDays(d, 7)) weeks.push(d);
  const results = useQueries({
    queries: weeks.map((from) => ({
      queryKey: ["aio-calendar", spaceId, from],
      queryFn: async () => { const r = await workies("calendar", { spaceId, from, days: 7 }); if (!r.ok) throw new Error("calendar"); return r.data; },
      enabled: !!spaceId, staleTime: 5 * 60_000,
    })),
  });
  const map = {};
  results.forEach((r) => (r.data?.days || []).forEach((d) => { map[d.date] = d; }));
  return map;
}

// Screen 1 of the mockup: date, start, end, people and (optionally) the kind of room, then "check availability".
export default function MkSearch({ catalog, value, onChange, onSubmit, nowFree, onOpenNow }) {
  const today = todayIL();
  const spaceId = catalog.spaces?.find((s) => s.bookingMode === "online")?.spaceId;
  const [dpOpen, setDpOpen] = useState(false);
  const [month, setMonth] = useState((value.date || today).slice(0, 7));
  const box = useRef(null);
  const cal = useMonthCalendar(spaceId, month);
  const valueCal = useMonthCalendar(spaceId, (value.date || today).slice(0, 7));
  const day = value.date ? dayInfo(value.date, catalog.weeklyHours, valueCal) : { open: true, byQuote: false };
  const { starts, last } = value.date ? hoursFor(day, value.date) : { starts: [], last: 0 };
  const ends = [];
  if (value.start) for (let m = toMin(value.start) + 60; m <= last; m += 60) ends.push(m);
  const dur = durOf(value.start, value.end);

  useEffect(() => {
    if (!dpOpen) return undefined;
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setDpOpen(false); };
    const esc = (e) => e.key === "Escape" && setDpOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [dpOpen]);

  const set = (patch) => onChange({ ...value, ...patch });
  const pickDate = (date) => {
    const d = dayInfo(date, catalog.weeklyHours, cal);
    const h = hoursFor(d, date);
    // Date first, then hours: nothing is chosen for the customer. Hours already chosen stay only if they fit the new day.
    const keep = value.start && h.starts.includes(toMin(value.start)) && (!value.end || toMin(value.end) <= h.last);
    set({ date, start: keep ? value.start : "", end: keep ? value.end : "" });
    setDpOpen(false);
  };
  const setStart = (m) => set({ start: toTime(m), end: value.end && toMin(value.end) > m && toMin(value.end) <= last ? value.end : "" });

  const [yy, mm] = month.split("-").map(Number);
  const firstDow = dowOf(`${month}-01`);
  const dim = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const maxDate = addDays(today, MAX_DAYS);
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push({ key: `b${i}`, off: true, text: "" });
  for (let n = 1; n <= dim; n++) {
    const v = `${month}-${pad(n)}`;
    const d = dayInfo(v, catalog.weeklyHours, cal);
    const off = v < today || v > maxDate || (!d.open && !d.byQuote) || (v === today && !hoursFor(d, v).starts.length && d.open);
    const quote = !d.open && d.byQuote;
    const on = v === value.date;
    cells.push(off
      ? { key: v, off: true, text: String(n), title: d.note || undefined }
      : { key: v, text: String(n), mark: quote ? "הצ״מ" : v === today ? "היום" : "", on, cls: `dp-d${on ? " dp-on" : ""}${v === today && !on ? " dp-today" : ""}`, aria: `${DOW[dowOf(v)]} ${n}.${mm}${quote ? ", הצעת מחיר בלבד" : ""}`, pick: () => pickDate(v) });
  }
  const shift = (n) => { const d = new Date(Date.UTC(yy, mm - 1 + n, 1)); setMonth(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`); };
  const types = (catalog.types || []).filter((t) => (catalog.spaces || []).some((s) => s.type === t.type));
  const isFriday = !day.open && day.byQuote;
  const closed = !day.open && !day.byQuote;
  const disabled = !value.date || closed || !value.start || !value.end || dur <= 0;
  const summary = !value.date ? "בחרו תאריך, ואחר כך שעות" : !value.start || !value.end ? `${short(value.date)} · בחרו שעת התחלה וסיום` : `${short(value.date)} · ${rng(value.start, value.end)} · ${durLabel(dur)} · ${value.att} משתתפים`;

  return (
    <section aria-labelledby="h-search" style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "980px", margin: "24px auto 0" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <h1 id="h-search" style={{ font: "600 32px/1.25 'Rubik', sans-serif", color: "#040308" }}>מה פנוי בוורקיז?</h1>
        <p style={{ fontSize: "15px", color: "#6B7280" }}>בוחרים מועד ומספר משתתפים, ורואים מיד אילו חדרים פנויים ובכמה.</p>
      </div>
      <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "16px", alignItems: "end" }}>
          <div className="field" style={{ position: "relative" }} ref={box}>
            <span id="lbl-date">תאריך</span>
            <button type="button" className="inp num" aria-labelledby="lbl-date" aria-expanded={dpOpen} onClick={() => { setMonth((value.date || today).slice(0, 7)); setDpOpen(!dpOpen); }}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", cursor: "pointer", textAlign: "right" }}>
              <span style={{ color: value.date ? "#040308" : "#6B7280" }}>{value.date ? `יום ${DOW[dowOf(value.date)]} · ${short(value.date)}${value.date === today ? " · היום" : ""}` : "בחרו תאריך"}</span>{calIcon}
            </button>
            {dpOpen && (
              <div role="dialog" aria-label="בחירת תאריך" style={{ position: "absolute", top: "74px", right: 0, zIndex: 30, width: "320px", maxWidth: "calc(100vw - 48px)", background: "#fff", border: "1px solid #E6E6E1", borderRadius: "14px", boxShadow: "0 12px 32px rgba(4,3,8,.16)", padding: "14px", display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <button type="button" className="dp-nav" aria-label="החודש הקודם" disabled={month <= today.slice(0, 7)} onClick={() => shift(-1)}>›</button>
                  <strong className="num" style={{ font: "600 16px 'Rubik', sans-serif", color: "#040308" }}>{MONTHS[mm - 1]} {yy}</strong>
                  <button type="button" className="dp-nav" aria-label="החודש הבא" disabled={month >= maxDate.slice(0, 7)} onClick={() => shift(1)}>‹</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "4px", textAlign: "center", fontSize: "12px", color: "#6B7280" }} aria-hidden="true">
                  {DOW.map((d) => <span key={d}>{d}</span>)}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: "4px" }}>
                  {cells.map((c) => (c.off
                    ? <span key={c.key} className="dp-off num" title={c.title}>{c.text}</span>
                    : (
                      <button key={c.key} type="button" className={c.cls} aria-label={c.aria} aria-pressed={c.on} onClick={c.pick}>
                        <span className="num">{c.text}</span><span style={{ fontSize: "9px", color: c.on ? "#FFC55A" : "#9A6B00" }}>{c.mark}</span>
                      </button>
                    )))}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", fontSize: "12px", color: "#6B7280", borderTop: "1px solid #F0F0EC", paddingTop: "8px" }}>
                  <span>שישי: הצעת מחיר · שבת וחגים: סגור</span>
                  <button type="button" className="btn-t" style={{ fontSize: "12px" }} onClick={() => pickDate(today)}>היום</button>
                </div>
              </div>
            )}
          </div>
          <label className="field">שעת התחלה
            <select className="inp num" disabled={!value.date || !starts.length} value={value.start ? toMin(value.start) : ""} onChange={(e) => setStart(Number(e.target.value))}>
              <option value="" disabled>{value.date ? "בחרו שעה" : "קודם בוחרים תאריך"}</option>
              {value.start && !starts.includes(toMin(value.start)) && <option value={toMin(value.start)}>{value.start}</option>}
              {starts.map((m) => <option key={m} value={m}>{toTime(m)}</option>)}
            </select>
          </label>
          <label className="field">שעת סיום
            <select className="inp num" disabled={!value.start} value={value.end ? toMin(value.end) : ""} onChange={(e) => set({ end: toTime(Number(e.target.value)) })}>
              <option value="" disabled>{value.start ? "בחרו שעה" : "קודם שעת התחלה"}</option>
              {value.end && !ends.includes(toMin(value.end)) && <option value={toMin(value.end)}>{value.end}</option>}
              {ends.map((m) => <option key={m} value={m}>{`${toTime(m)} (${durLabel(m - toMin(value.start))})`}</option>)}
            </select>
          </label>
          <div className="field"><span id="lbl-att">משתתפים</span>
            <div role="group" aria-labelledby="lbl-att" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button type="button" className="stp" aria-label="הפחתת משתתף" onClick={() => set({ att: Math.max(1, value.att - 1) })}>−</button>
              <span className="num" aria-live="polite" style={{ minWidth: "36px", textAlign: "center", font: "600 18px 'Rubik', sans-serif", color: "#040308" }}>{value.att}</span>
              <button type="button" className="stp" aria-label="הוספת משתתף" onClick={() => set({ att: Math.min(80, value.att + 1) })}>+</button>
            </div>
          </div>
        </div>
        {types.length > 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <span style={{ fontSize: "13px", fontWeight: 500 }}>סוג חדר (לא חובה)</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {types.map((t) => {
                const on = value.types.includes(t.type);
                return (
                  <button key={t.type} type="button" className={on ? "chip chip-on" : "chip"} aria-pressed={on}
                    onClick={() => set({ types: on ? value.types.filter((x) => x !== t.type) : [...value.types, t.type] })}>{t.typeLabel}</button>
                );
              })}
            </div>
          </div>
        )}
        {isFriday && <p role="status" style={{ fontSize: "14px", color: "#7A5300", background: "#FFF4DC", padding: "10px 14px", borderRadius: "10px" }}>בימי שישי מזמינים דרך הצעת מחיר. נחזור אליכם עם זמינות ומחיר.</p>}
        {closed && <p role="alert" style={{ fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{day.note ? `${day.note}: ` : ""}היום הזה סגור להזמנה. בחרו תאריך אחר.</p>}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", alignItems: "center", justifyContent: "space-between" }}>
          <span className="num" style={{ fontSize: "14px", color: "#6B7280" }}>{summary}</span>
          <button type="button" className="btn btn-p" style={{ minWidth: "220px" }} disabled={disabled} onClick={onSubmit}>בדיקת זמינות ‹</button>
        </div>
      </div>
      <p style={{ fontSize: "14px", color: "#6B7280", textAlign: "center" }}>
        בלי הרשמה ובלי הזדהות: רואים מחירים וזמינות של כל חדר, וממלאים פרטים רק לפני התשלום. לקוחות Workies:{" "}
        <Link to={MEMBER_PATH} className="btn-t" style={{ fontSize: "14px", fontWeight: 600 }}>כניסה לאזור האישי שלי</Link>
      </p>
      {nowFree?.rooms?.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "8px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "6px 16px" }}>
            <h2 className="num" style={{ font: "600 22px 'Rubik', sans-serif", color: "#040308" }}>{nowFree.title}</h2>
            <span style={{ fontSize: "14px", color: "#6B7280" }}>לחיצה פותחת את החדר עם השעה כבר מסומנת</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "16px" }}>
            {nowFree.rooms.map((r) => (
              <button key={r.space.spaceId} type="button" className="card" onClick={() => onOpenNow(r)} aria-label={`${r.space.name}, פנוי ${rng(r.start, r.end)}`}
                style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column", textAlign: "right", cursor: "pointer", border: "1px solid #E6E6E1", background: "#fff", font: "inherit" }}>
                <div style={{ height: "150px", width: "100%", background: r.space.images?.[0] ? `center / cover no-repeat url("${r.space.images[0]}")` : bgOf(r.space.spaceId), position: "relative" }}>
                  <span className="num" style={{ position: "absolute", top: "10px", right: "10px", background: "#E3F4EA", color: "#146C3B", font: "600 12px/24px 'Rubik', sans-serif", padding: "0 10px", borderRadius: "999px" }}>{`פנוי ${rng(r.start, r.end)}`}</span>
                </div>
                <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: "4px" }}>
                  <strong style={{ color: "#040308", fontSize: "16px" }}>{r.space.name}</strong>
                  <span className="num" style={{ fontSize: "13px", color: "#6B7280" }}>{[r.space.capacity && `עד ${r.space.capacity} משתתפים`, r.space.subtitle].filter(Boolean).join(" · ")}</span>
                  <span className="num" style={{ fontSize: "14px", color: "#040308", fontWeight: 600, marginTop: "4px" }}>{unitPrice(r.space, catalog.currency)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
