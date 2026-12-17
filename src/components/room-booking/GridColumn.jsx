import { useRef } from "react";
import { toMin, fromMin, parseYmd, addDays, dayLabel, creditsLabel, timeRange, ltr } from "@/lib/roomBooking";

// One calendar column: a room on a given day. Click books an hour, dragging down marks a longer range.
// unverified: why the AIO availability of this column is not known right now (still loading, or AIO did not answer).
// An AIO room is then shown with no free hour at all, so nobody books a time that may already be taken.
export default function GridColumn({ col, entries, data, slot, from, count, slotH, drag, setDrag, onSelect, onOpen, unverified }) {
  const { rules, today, now, me } = data;
  const { space, date } = col;
  const staff = me.kind === "staff";
  const ptr = useRef("mouse");
  const isDay = space.booking_unit === "day";
  const bookable = staff || (space.tenant_self_booking && space.booking_mode !== "quote_only");
  const aioClosed = !!data.aio?.closed?.includes(date) && data.aio.space_ids.includes(space.id);
  const isAio = !!data.aio?.space_ids?.includes(space.id);
  const unknown = !!unverified && !!space.aio && date >= today;
  // In AIO rooms the booking window, the closed days and the opening hours of each day are AIO's own.
  const closedDay = aioClosed || !staff && (isAio
    ? date < today || date > (rules.last_bookable_date || addDays(today, rules.max_advance_days)) || data.aio.policy_ok === false
    : (rules.closed_weekdays || []).includes(parseYmd(date).getDay()) || date < today || date > addDays(today, rules.max_advance_days));
  const dayHours = isAio ? data.aio.hours?.[date] : null;
  const occupied = Array.from({ length: count }, (_, i) => entries.some((e) => toMin(e.start) < from + (i + 1) * slot && toMin(e.end) > from + i * slot));
  const outside = (i) => !staff && !!dayHours && (from + i * slot < toMin(dayHours.open) || from + (i + 1) * slot > toMin(dayHours.close));
  const past = (i) => (!staff && date === today && fromMin(from + i * slot) < now) || outside(i);
  const maxSlots = staff ? count : Math.round((rules.max_consecutive_hours * 60) / slot);

  const finish = (a, b) => {
    const lo = Math.min(a, b);
    let hi = Math.max(a, b);
    if (lo === hi) hi = lo + Math.ceil(60 / slot) - 1;
    hi = Math.min(hi, count - 1, lo + maxSlots - 1);
    let end = lo;
    while (end < hi && !occupied[end + 1] && !past(end + 1)) end++;
    onSelect({ space_id: space.id, date, start: fromMin(from + lo * slot), end: fromMin(from + (end + 1) * slot) });
  };
  // Touch: a quick tap books an hour; holding a moment then sliding the finger marks a range.
  const hold = useRef(null);
  const touchStart = (e, i) => {
    const t = e.touches[0];
    hold.current = { x: t.clientX, y: t.clientY, dragging: false };
    hold.current.timer = setTimeout(() => {
      hold.current.dragging = true;
      navigator.vibrate?.(15);
      setDrag({ key: col.key, a: i, b: i, finish, touch: true });
    }, 250);
  };
  const touchMove = (e) => {
    const h = hold.current;
    if (!h || h.dragging) return;
    const t = e.touches[0];
    if (Math.abs(t.clientX - h.x) > 8 || Math.abs(t.clientY - h.y) > 8) { clearTimeout(h.timer); hold.current = null; }
  };
  const touchEnd = (e, i) => {
    const h = hold.current;
    hold.current = null;
    if (!h) return;
    clearTimeout(h.timer);
    e.preventDefault();
    if (!h.dragging) finish(i, i);
  };
  const sel = drag?.key === col.key ? [Math.min(drag.a, drag.b), Math.max(drag.a, drag.b)] : null;
  const pos = (e) => {
    const top = Math.max(0, ((toMin(e.start) - from) / slot) * slotH);
    const bottom = Math.min(count * slotH, ((toMin(e.end) - from) / slot) * slotH);
    return { top: top + 1, height: Math.max(16, bottom - top - 2) };
  };
  const nowTop = date === today ? ((toMin(now) - from) / slot) * slotH : -1;
  const dayFree = isDay && bookable && !unknown && !closedDay && !entries.length && !(date === today && !staff && rules.hours_from < now);

  return (
    <div className="rb-col" style={{ height: count * slotH }}>
      {!isDay && Array.from({ length: count }, (_, i) => {
        const time = fromMin(from + i * slot);
        return (
          <button
            key={i} type="button" className="rb-cell" data-hour={(from + i * slot) % 60 === 0}
            data-sel={!!sel && i >= sel[0] && i <= sel[1]}
            disabled={unknown || closedDay || !bookable || occupied[i] || past(i)}
            aria-label={`${dayLabel(date)} · ${ltr(time)} · ${space.name} · ${unknown ? "לא ניתן לאמת זמינות" : occupied[i] ? "תפוס" : closedDay || !bookable || past(i) ? "לא זמין" : "פנוי"}`}
            data-col={col.key} data-idx={i}
            onPointerDown={(e) => { ptr.current = e.pointerType; if (e.pointerType === "mouse" && e.button === 0) setDrag({ key: col.key, a: i, b: i, finish }); }}
            onPointerEnter={() => drag?.key === col.key && !drag.touch && setDrag({ ...drag, b: i })}
            onTouchStart={(e) => touchStart(e, i)}
            onTouchMove={touchMove}
            onTouchEnd={(e) => touchEnd(e, i)}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => { if (e.detail === 0 || ptr.current === "pen") finish(i, i); }}
          />
        );
      })}
      {isDay && dayFree && (
        <button type="button" className="rb-day" aria-label={`${dayLabel(date)} · ${space.name} · פנוי ליום שלם`} onClick={() => onSelect({ space_id: space.id, date, start: rules.hours_from, end: rules.hours_to })}>
          פנוי · הזמנת יום שלם
        </button>
      )}
      {unknown ? <div className="rb-unknown" role="note">{unverified}</div> : (aioClosed || (isDay && !dayFree && !entries.length) || (!isDay && !bookable)) && (
        <div className="rb-closed">{bookable ? "סגור" : "בתיאום עם הצוות"}</div>
      )}
      {entries.map((e) => {
        const b = e.booking;
        if (e.aio && !e.linked && !b && e.mine) return <div key={e.key} className="rb-block rb-mine" style={pos(e)}><b>ההזמנה שלי</b>{timeRange(e.start, e.end)}</div>;
        if (e.aio && !e.linked && !b) return <div key={e.key} className="rb-block rb-aio" style={pos(e)}><b>{staff ? "תפוס · AIO" : "תפוס"}</b>{timeRange(e.start, e.end)}</div>;
        if (!b) return <div key={e.key} className="rb-block rb-busy" style={pos(e)}><b>{e.linked ? "חסום · מקושר" : "תפוס"}</b>{timeRange(e.start, e.end)}</div>;
        const cls = `rb-block ${e.mine ? "rb-mine" : "rb-other"} ${b.status === "pending_approval" ? "rb-pending" : ""}`;
        return (
          <button key={e.key} type="button" className={cls} style={pos(e)} onClick={() => onOpen(b)}>
            <b>{e.mine ? b.title || "ההזמנה שלי" : b.account_name || b.user_name || "הזמנה"}</b>
            {timeRange(e.start, e.end)}{b.credits ? ` · ${creditsLabel(b.credits)}` : ""}
          </button>
        );
      })}
      {nowTop >= 0 && nowTop <= count * slotH && <div className="rb-now" style={{ top: nowTop }} />}
    </div>
  );
}