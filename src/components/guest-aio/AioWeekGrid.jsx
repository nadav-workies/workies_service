import { useEffect, useRef, useState } from "react";
import { freeEnd, minLength, toMin, toTime, todayIL, shortDate } from "@/lib/guestAio";
import "@/components/room-booking/RoomBooking.css";

const SLOT = 30;
const H = 24;

// The week of one space, as in the tenants' booking calendar: drag with the mouse (or hold and slide a finger) to mark
// a range; a click books the shortest allowed length, and a later click further down the same day extends it.
// Taken times and closed days cannot be picked. The keyboard works too: every half hour is a button.
export default function AioWeekGrid({ days, space, sel, onSel }) {
  const today = todayIL();
  const min = minLength(space);
  const open = days.filter((d) => d.open);
  const from = open.length ? Math.min(...open.map((d) => toMin(d.from))) : 480;
  const to = open.length ? Math.max(...open.map((d) => toMin(d.to))) : 1320;
  const count = Math.max(1, Math.round((to - from) / SLOT));
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  dragRef.current = drag;
  const hold = useRef(null);
  const ptr = useRef("mouse");

  const free = (d, i) => {
    const m = from + i * SLOT;
    return d.open && freeEnd(d, m) > m;
  };
  const pick = (d, a, b) => {
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const start = from + lo * SLOT;
    const limit = freeEnd(d, start);
    if (limit - start < min) return;
    const end = Math.min(Math.max(from + (hi + 1) * SLOT, start + min), limit);
    onSel({ date: d.date, start: toTime(start), end: toTime(end) });
  };
  // A click: inside the same day and after the chosen start it moves the end there; anywhere else it starts anew.
  const tap = (d, i) => {
    if (sel.date === d.date && sel.start) {
      const s = toMin(sel.start);
      const m = from + i * SLOT;
      if (m >= s && m + SLOT <= freeEnd(d, s) && m + SLOT > toMin(sel.end)) return pick(d, (s - from) / SLOT, i);
    }
    pick(d, i, i);
  };

  useEffect(() => {
    const up = () => { const g = dragRef.current; if (g) { dragRef.current = null; setDrag(null); if (g.a !== g.b) pick(g.day, g.a, g.b); else tap(g.day, g.a); } };
    const move = (e) => {
      const g = dragRef.current;
      if (!g || !g.touch) return;
      e.preventDefault();
      const t = e.touches[0];
      const cell = document.elementFromPoint(t.clientX, t.clientY)?.closest(".rb-cell");
      if (cell?.dataset.date === g.day.date && Number(cell.dataset.idx) !== g.b) setDrag({ ...g, b: Number(cell.dataset.idx) });
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("touchend", up);
    window.addEventListener("touchmove", move, { passive: false });
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("touchend", up);
      window.removeEventListener("touchmove", move);
    };
  });

  const block = (a, b) => {
    const top = Math.max(0, ((toMin(a) - from) / SLOT) * H);
    const bottom = Math.min(count * H, ((toMin(b) - from) / SLOT) * H);
    return { top: top + 1, height: Math.max(14, bottom - top - 2) };
  };

  return (
    <div className="rb-scroll rounded-xl border border-border">
      <div className="rb-grid" style={{ gridTemplateColumns: `44px repeat(${days.length}, minmax(64px, 1fr))`, "--rb-slot": `${H}px` }}>
        <div className="rb-corner">שעה</div>
        {days.map((d) => (
          <div key={d.date} className="rb-head" data-today={d.date === today}>
            <p className="text-xs font-semibold">{d.dayLabel}</p>
            <p dir="ltr" className="text-xs tabular-nums text-muted-foreground">{shortDate(d.date)}</p>
          </div>
        ))}
        <div>{Array.from({ length: count }, (_, i) => <div key={i} className="rb-time">{(from + i * SLOT) % 60 === 0 ? toTime(from + i * SLOT) : ""}</div>)}</div>
        {days.map((d) => {
          const range = drag?.day.date === d.date ? [Math.min(drag.a, drag.b), Math.max(drag.a, drag.b)] : null;
          const mine = sel.date === d.date && sel.start && sel.end;
          return (
            <div key={d.date} className="rb-col" style={{ height: count * H }}>
              {Array.from({ length: count }, (_, i) => {
                const ok = free(d, i) && d.date >= today;
                return (
                  <button key={i} type="button" className="rb-cell" data-hour={(from + i * SLOT) % 60 === 0} data-sel={!!range && i >= range[0] && i <= range[1]}
                    data-date={d.date} data-idx={i} disabled={!ok}
                    aria-label={`${d.dayLabel} ${shortDate(d.date)} ${toTime(from + i * SLOT)}, ${ok ? "פנוי" : "לא זמין"}`}
                    onPointerDown={(e) => { ptr.current = e.pointerType; if (e.pointerType === "mouse" && e.button === 0) setDrag({ day: d, a: i, b: i }); }}
                    onPointerEnter={() => drag?.day.date === d.date && !drag.touch && setDrag({ ...drag, b: i })}
                    onTouchStart={(e) => {
                      const t = e.touches[0];
                      hold.current = { x: t.clientX, y: t.clientY, dragging: false };
                      hold.current.timer = setTimeout(() => { hold.current.dragging = true; navigator.vibrate?.(15); setDrag({ day: d, a: i, b: i, touch: true }); }, 250);
                    }}
                    onTouchMove={(e) => {
                      const h = hold.current;
                      if (!h || h.dragging) return;
                      const t = e.touches[0];
                      if (Math.abs(t.clientX - h.x) > 8 || Math.abs(t.clientY - h.y) > 8) { clearTimeout(h.timer); hold.current = null; }
                    }}
                    onTouchEnd={(e) => {
                      const h = hold.current;
                      hold.current = null;
                      if (!h) return;
                      clearTimeout(h.timer);
                      e.preventDefault();
                      if (!h.dragging) tap(d, i);
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => { if (e.detail === 0 || ptr.current === "pen") tap(d, i); }}
                  />
                );
              })}
              {!d.open && <div className="rb-closed">{d.note || "סגור"}</div>}
              {(d.busy || []).map((b) => <div key={b.from} className="rb-block rb-busy" style={block(b.from, b.to)}><b>תפוס</b></div>)}
              {mine && !range && <div className="rb-block rb-mine pointer-events-none" style={block(sel.start, sel.end)}><b dir="ltr">{sel.start}–{sel.end}</b></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
