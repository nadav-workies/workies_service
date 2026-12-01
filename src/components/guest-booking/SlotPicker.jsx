import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { tMin, tStr, rangeOpen } from "@/lib/guestBooking";

// Half-hour chips. Drag across them to mark a range (on phones: long press, then slide),
// or tap the start and then the end.
// readOnly: shows only when the space is free, nothing can be picked.
export default function SlotPicker({ open, close, busy, earliest, sel, minMinutes, onChange, readOnly }) {
  const [extending, setExtending] = useState(false);
  const drag = useRef(null);
  const live = useRef({});
  const slots = [];
  for (let m = open; m < close; m += 30) slots.push(m);
  const free = (start, minutes) => rangeOpen({ busy, start, minutes, earliest, close });
  const s = sel ? tMin(sel.start) : -1;
  const e = sel ? s + sel.minutes : -1;
  const minLen = Math.max(30, Math.ceil(minMinutes / 30) * 30);

  const tap = (m) => {
    if (extending && sel && m >= s && m + 30 - s >= minLen && free(s, m + 30 - s)) {
      onChange({ start: sel.start, minutes: m + 30 - s });
      return setExtending(false);
    }
    onChange({ start: tStr(m), minutes: free(m, minLen) ? minLen : 30 });
    setExtending(true);
  };
  // The range from the first slot to the one under the pointer, stopping at the first taken slot.
  const range = (a, m) => {
    let lo = a, hi = a;
    while (hi < m && free(a, hi + 60 - a)) hi += 30;
    while (lo > m && free(lo - 30, a + 60 - lo)) lo -= 30;
    Object.assign(drag.current, { lo, len: hi + 30 - lo });
    onChange({ start: tStr(lo), minutes: hi + 30 - lo });
  };
  const down = (ev, m) => {
    if (ev.button) return;
    const d = { anchor: m, active: ev.pointerType !== "touch", moved: false, x: ev.clientX, y: ev.clientY };
    drag.current = d;
    if (!d.active) d.timer = setTimeout(() => { d.active = d.moved = true; navigator.vibrate?.(15); range(m, m); }, 280);
  };
  live.current = {
    move: (ev) => {
      const d = drag.current;
      if (!d) return;
      if (!d.active) { if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 10) live.current.up(true); return; }
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest("[data-m]");
      if (!el || (!d.moved && Number(el.dataset.m) === d.anchor)) return;
      d.moved = true;
      range(d.anchor, Number(el.dataset.m));
    },
    up: (cancelled) => {
      const d = drag.current;
      if (!d) return;
      clearTimeout(d.timer);
      drag.current = null;
      if (cancelled) return;
      if (!d.moved) return tap(d.anchor);
      if (d.len < minLen && free(d.lo, minLen)) onChange({ start: tStr(d.lo), minutes: minLen });
      setExtending(false);
    },
  };
  useEffect(() => {
    const move = (ev) => live.current.move(ev);
    const up = () => live.current.up(false);
    const cancel = () => live.current.up(true);
    // Once a touch drag has started, the page must not scroll under the finger.
    const touch = (ev) => { if (drag.current?.active) ev.preventDefault(); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("touchmove", touch, { passive: false });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("touchmove", touch);
    };
  }, []);

  if (!slots.some((m) => free(m, 30))) return <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">אין שעות פנויות ביום הזה. בחרו יום אחר.</p>;
  return (
    <div className="space-y-3">
      <p className={cn("text-sm text-muted-foreground", readOnly && "hidden")}>
        <span className="hidden sm:inline">גוררים על השעות כדי לסמן טווח, או לוחצים על שעת ההתחלה ואז על שעת הסיום.</span>
        <span className="sm:hidden">לחיצה ארוכה והחלקה מסמנת טווח. אפשר גם ללחוץ על שעת ההתחלה ואז על שעת הסיום.</span>
      </p>
      <div aria-disabled={readOnly || undefined} className={cn(readOnly && "pointer-events-none")}>
      <div className="grid select-none grid-cols-4 gap-2 [-webkit-touch-callout:none] sm:grid-cols-6 lg:grid-cols-8" onContextMenu={(ev) => ev.preventDefault()}>
        {slots.map((m) => {
          const taken = !free(m, 30);
          const on = m >= s && m < e;
          return (
            <button key={m} type="button" data-m={m} disabled={taken} aria-pressed={on}
              onPointerDown={(ev) => down(ev, m)} onClick={(ev) => ev.detail === 0 && tap(m)}
              className={cn("h-11 rounded-xl border text-sm font-semibold tabular-nums transition-colors",
                on ? "border-primary bg-primary text-primary-foreground" : taken ? "border-transparent bg-muted text-muted-foreground/50 line-through" : "border-border bg-card hover:border-primary")}>
              {tStr(m)}
            </button>
          );
        })}
      </div>
      </div>
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded border border-border bg-card" />פנוי</span>
        {!readOnly && <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-primary" />הבחירה שלך</span>}
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-muted" />תפוס</span>
      </div>
    </div>
  );
}