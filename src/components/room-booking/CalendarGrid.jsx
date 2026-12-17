import { useEffect, useRef, useState } from "react";
import GridColumn from "@/components/room-booking/GridColumn";
import { toMin, fromMin, dayLabel } from "@/lib/roomBooking";
import "@/components/room-booking/RoomBooking.css";

export default function CalendarGrid({ columns, data, weekly, onSelect, onOpen, onPreview, unverified }) {
  const { rules, busy, today } = data;
  const slot = rules.slot_minutes || 30;
  const from = toMin(rules.hours_from);
  const count = Math.round((toMin(rules.hours_to) - from) / slot);
  const slotH = slot === 15 ? 14 : slot === 60 ? 40 : 22;
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  dragRef.current = drag;

  useEffect(() => {
    const up = () => { const d = dragRef.current; if (d) { dragRef.current = null; setDrag(null); d.finish(d.a, d.b); } };
    // Finger drag: once a long press started a range, follow the finger instead of scrolling.
    const move = (e) => {
      const d = dragRef.current;
      if (!d || !d.touch) return;
      e.preventDefault();
      const t = e.touches[0];
      const cell = document.elementFromPoint(t.clientX, t.clientY)?.closest(".rb-cell");
      if (cell?.dataset.col === d.key && Number(cell.dataset.idx) !== d.b) setDrag({ ...d, b: Number(cell.dataset.idx) });
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("touchend", up);
    window.addEventListener("touchmove", move, { passive: false });
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("touchend", up);
      window.removeEventListener("touchmove", move);
    };
  }, []);

  return (
    <div className="rb-scroll">
      <div className="rb-grid" style={{ gridTemplateColumns: `52px repeat(${columns.length}, minmax(104px, 1fr))`, "--rb-slot": `${slotH}px` }}>
        <div className="rb-corner">שעות</div>
        {columns.map(({ key, space, date }) => weekly ? (
          <div key={key} className="rb-head" data-today={date === today}>
            <p className="text-sm font-semibold">{dayLabel(date)}</p>
            {date === today && <p className="text-xs text-muted-foreground">היום</p>}
          </div>
        ) : (
          <div key={key} className="rb-head" style={{ "--rb-color": space.color || undefined }}>
            <button type="button" className="rb-thumb" onClick={() => onPreview(space)} aria-label={`לצפייה בחדר ${space.name}`}>
              {space.images[0] && <img src={space.images[0]} alt="" loading="lazy" />}
              <span>לצפייה בחדר</span>
            </button>
            <p className="mt-1.5 text-sm font-semibold truncate">{space.name}</p>
            <p className="text-xs text-muted-foreground">{space.capacity ? `עד ${space.capacity}` : ""}{space.booking_unit === "day" ? " · יום שלם" : ""}</p>
          </div>
        ))}
        <div>
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="rb-time">{(from + i * slot) % 60 === 0 ? fromMin(from + i * slot) : ""}</div>
          ))}
        </div>
        {columns.map((col) => (
          <GridColumn
            key={col.key} col={col} data={data} slot={slot} from={from} count={count} slotH={slotH}
            entries={busy.filter((e) => e.space_id === col.space.id && e.date === col.date)}
            drag={drag} setDrag={setDrag} onSelect={onSelect} onOpen={onOpen} unverified={unverified}
          />
        ))}
      </div>
    </div>
  );
}