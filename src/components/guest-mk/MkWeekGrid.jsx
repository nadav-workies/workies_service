import { Fragment, useEffect, useRef, useState } from "react";
import { freeEnd, minLength, toMin, toTime, todayIL, nextHalfHour } from "@/lib/guestAio";
import { DOW, dowOf, short, rng } from "@/components/guest-mk/mkUtil";

const SLOT = 30;
const ROW = 22;

// The room's week, as in the mockup: drag with the mouse (or hold and slide a finger) to mark a range.
// A click books the shortest allowed length, and a later click further down the same day extends it.
// Taken times and closed days cannot be picked. Every free half hour is a button, so the keyboard works too.
export default function MkWeekGrid({ days, space, sel, onSel }) {
  const today = todayIL();
  const min = minLength(space);
  const open = days.filter((d) => d.open);
  const from = open.length ? Math.min(...open.map((d) => toMin(d.from))) : 480;
  const to = open.length ? Math.max(...open.map((d) => toMin(d.to))) : 1200;
  const count = Math.max(1, Math.round((to - from) / SLOT));
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  dragRef.current = drag;
  const hold = useRef(null);
  const ptr = useRef("mouse");

  const free = (d, i) => {
    const m = from + i * SLOT;
    return d.open && d.date >= today && freeEnd(d, m) > m;
  };
  const pick = (d, a, b) => {
    const start = from + Math.min(a, b) * SLOT;
    const limit = freeEnd(d, start);
    if (limit - start < min) return;
    const end = Math.min(Math.max(from + (Math.max(a, b) + 1) * SLOT, start + min), limit);
    onSel({ date: d.date, start: toTime(start), end: toTime(end) });
  };
  const tap = (d, i) => {
    if (sel.date === d.date && sel.start) {
      const s = toMin(sel.start);
      const m = from + i * SLOT;
      if (m >= s && m + SLOT <= freeEnd(d, s) && m + SLOT > toMin(sel.end)) return pick(d, (s - from) / SLOT, i);
    }
    return pick(d, i, i);
  };

  useEffect(() => {
    const up = () => {
      const g = dragRef.current;
      if (!g) return;
      dragRef.current = null;
      setDrag(null);
      if (g.a !== g.b) pick(g.day, g.a, g.b); else tap(g.day, g.a);
    };
    const move = (e) => {
      const g = dragRef.current;
      if (!g || !g.touch) return;
      e.preventDefault();
      const t = e.touches[0];
      const cell = document.elementFromPoint(t.clientX, t.clientY)?.closest("[data-mkcell]");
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

  const rows = (a, b) => {
    const r1 = Math.max(0, Math.round((toMin(a) - from) / SLOT));
    const r2 = Math.min(count, Math.round((toMin(b) - from) / SLOT));
    return `${r1 + 2} / ${Math.max(r1 + 1, r2) + 2}`;
  };
  const hours = [];
  for (let i = 0; i < count; i += 2) hours.push(i);

  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ display: "grid", gridTemplateColumns: `56px repeat(${days.length}, minmax(84px, 1fr))`, gridTemplateRows: `48px repeat(${count}, ${ROW}px)`, minWidth: "660px", userSelect: "none" }}>
        <span style={{ gridColumn: 1, gridRow: 1, borderBottom: "1px solid #E6E6E1", borderLeft: "1px solid #EFEFEA" }} />
        {days.map((d, c) => {
          const isToday = d.date === today;
          const quote = !d.open && d.byQuote;
          return (
            <div key={d.date} style={{ gridColumn: c + 2, gridRow: 1, borderBottom: "1px solid #E6E6E1", borderLeft: "1px solid #EFEFEA", borderTop: `3px solid ${isToday ? "#FFC55A" : "transparent"}`, background: isToday ? "#FFF8E8" : quote ? "#FFFBF1" : "#fff", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: "1px" }}>
              <strong style={{ fontSize: "12px", color: "#040308" }}>{isToday ? "היום" : `יום ${DOW[dowOf(d.date)]}`}</strong>
              <span className="num" style={{ fontSize: "11px", color: "#6B7280" }}>{short(d.date)}</span>
            </div>
          );
        })}
        {hours.map((i) => (
          <span key={i} className="num" style={{ gridColumn: 1, gridRow: `${i + 2} / ${Math.min(i + 2, count) + 2}`, fontSize: "11px", color: "#6B7280", textAlign: "center", borderLeft: "1px solid #EFEFEA" }}>{toTime(from + i * SLOT)}</span>
        ))}
        {days.map((d, c) => {
          const range = drag?.day.date === d.date ? [Math.min(drag.a, drag.b), Math.max(drag.a, drag.b)] : null;
          const closedCls = !d.open ? (d.byQuote ? "cq" : "cx") : null;
          return (
            <Fragment key={d.date}>
              {Array.from({ length: count }, (_, i) => {
                const style = { gridColumn: c + 2, gridRow: i + 2 };
                if (closedCls) return <span key={i} className={closedCls} style={style} />;
                if (!free(d, i)) return <span key={i} className={d.date < today || (d.date === today && from + i * SLOT < nextHalfHour()) ? "cp" : "cb"} style={style} />;
                const on = !!range && i >= range[0] && i <= range[1];
                return (
                  <button key={i} type="button" className={on ? "cf cf-sel" : "cf"} style={style} data-mkcell="" data-date={d.date} data-idx={i}
                    aria-label={`יום ${DOW[dowOf(d.date)]} ${short(d.date)} ${toTime(from + i * SLOT)}, פנוי`}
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
              {!d.open && (
                <span style={{ gridColumn: c + 2, gridRow: `2 / ${count + 2}`, display: "flex", alignItems: "center", justifyContent: "center", font: "600 12px 'Heebo', sans-serif", color: d.byQuote ? "#7A5300" : "#6B7280", zIndex: 2, pointerEvents: "none", textAlign: "center", padding: "0 4px" }}>
                  {d.byQuote ? "הצעת מחיר" : d.note || "סגור"}
                </span>
              )}
              {d.open && (d.busy || []).map((b) => (
                <span key={b.from} role="img" className="ev ev-busy" style={{ gridColumn: c + 2, gridRow: rows(b.from, b.to) }} aria-label={`תפוס ${rng(b.from, b.to)}`}>
                  <strong style={{ fontSize: "11px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>תפוס</strong>
                  <span className="num" style={{ fontSize: "11px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{rng(b.from, b.to)}</span>
                </span>
              ))}
              {d.open && !range && sel.date === d.date && sel.start && sel.end && (
                <span role="img" className="ev ev-sel" style={{ gridColumn: c + 2, gridRow: rows(sel.start, sel.end) }} aria-label={`הבחירה שלך ${rng(sel.start, sel.end)}`}>
                  <strong style={{ fontSize: "11px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>הבחירה שלך</strong>
                  <span className="num" style={{ fontSize: "11px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{rng(sel.start, sel.end)}</span>
                </span>
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
