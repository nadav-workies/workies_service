import { useEffect, useRef, useState } from "react";
import { WORKIES_ROOMS, WORKIES_PUBLIC_AREAS } from "@/lib/workiesRooms";
import { FLOOR_PLAN_IMAGE, FLOOR_PLAN_ROOMS, FLOOR_PLAN_PUBLIC_AREAS, ROOM_AREA_ALIASES } from "@/components/servicemap/floorPlanLayout";
import { roomLocation, areaLocation } from "@/components/tickets/new/locationValue";

const ROOMS = Object.fromEntries(WORKIES_ROOMS.map((r) => [r.room_number, r]));
const AREAS = Object.fromEntries(WORKIES_PUBLIC_AREAS.map((a) => [a.area_key, a]));
const ALIAS_BY_ROOM = Object.fromEntries(Object.entries(ROOM_AREA_ALIASES).map(([key, room]) => [room, key]));
const CORRIDORS = WORKIES_PUBLIC_AREAS.filter((a) => a.requires_near_room);
const VIEW = { x: 30, width: 964 };

// לשירותים, ללאונג' ולטרקלין יש כמה מיקומים באותו שם: מציינים את החדר הסמוך כדי שהצוות יידע לאן ללכת.
function nearestRoom(box) {
  const gap = (a, aLen, b, bLen) => Math.max(0, a - (b + bLen), b - (a + aLen));
  let best = null;
  for (const r of FLOOR_PLAN_ROOMS) {
    const d = Math.hypot(gap(box.x, box.width, r.x, r.width), gap(box.y, box.height, r.y, r.height));
    if (!best || d < best.d) best = { d, number: r.number };
  }
  return best.number;
}
const locationText = (box) =>
  FLOOR_PLAN_PUBLIC_AREAS.filter((b) => b.key === box.key).length > 1 ? `ליד חדר ${nearestRoom(box)}` : "";

export default function LocationMap({ value, onChange, preferPublic }) {
  const scroller = useRef(null);
  const [picked, setPicked] = useState(null);

  const roomSelected = (n) => value?.room_number === n || (!!value?.public_area_key && ALIAS_BY_ROOM[n] === value.public_area_key);
  const areaSelected = (b) => value?.public_area_key === b.key &&
    (picked ? picked === b.id : !value.public_area_location || value.public_area_location === locationText(b));

  // בטלפון המפה רחבה מהמסך: פותחים אותה על המיקום המסומן, או במרכז.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const box = FLOOR_PLAN_ROOMS.find((b) => roomSelected(b.number)) || FLOOR_PLAN_PUBLIC_AREAS.find(areaSelected);
    const center = box ? (box.x + box.width / 2 - VIEW.x) / VIEW.width : 0.5;
    el.scrollLeft = center * el.scrollWidth - el.clientWidth / 2;
    // רק בפתיחה, כדי שהמפה לא תזוז מתחת לאצבע
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickRoom = (b) => {
    setPicked(null);
    const alias = preferPublic && ALIAS_BY_ROOM[b.number];
    onChange(alias ? areaLocation(AREAS[alias]) : roomLocation(ROOMS[b.number]));
  };
  const pickArea = (b) => { setPicked(b.id); onChange(areaLocation(AREAS[b.key], locationText(b))); };

  const spot = (key, b, label, selected, onSelect) => (
    <g key={key} role="button" tabIndex={0} aria-label={label} aria-pressed={selected} onClick={onSelect}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(); } }}
      className="group cursor-pointer outline-none">
      <title>{label}</title>
      <rect x={b.x} y={b.y} width={b.width} height={b.height} rx={3} strokeWidth={selected ? 5 : 2.5}
        className={selected ? "fill-primary/40 stroke-foreground" : "fill-transparent stroke-transparent group-hover:stroke-primary group-focus-visible:stroke-primary"} />
    </g>
  );

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">לוחצים על החדר או האזור במפה. אפשר לגרור את המפה לצדדים.</p>
      <div ref={scroller} className="overflow-x-auto rounded-lg border bg-white" dir="ltr">
        <svg viewBox="30 138 964 486" className="block w-full min-w-[860px]" aria-label="מפת המתחם לבחירת מיקום">
          <image href={FLOOR_PLAN_IMAGE} x="0" y="0" width="1024" height="750" />
          {FLOOR_PLAN_ROOMS.map((b) => spot(b.number, b, `חדר ${b.number}`, roomSelected(b.number), () => pickRoom(b)))}
          {FLOOR_PLAN_PUBLIC_AREAS.map((b) => spot(b.id, b, `${AREAS[b.key].area_label} ${locationText(b)}`.trim(), areaSelected(b), () => pickArea(b)))}
        </svg>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {CORRIDORS.map((a) => (
          <button key={a.area_key} type="button" aria-pressed={value?.public_area_key === a.area_key}
            onClick={() => { setPicked(null); onChange(areaLocation(a)); }}
            className={`h-10 rounded-lg border text-xs transition-all ${value?.public_area_key === a.area_key ? "border-primary bg-primary/10 font-semibold" : "border-border bg-card"}`}>
            {a.area_label}
          </button>
        ))}
      </div>
    </div>
  );
}
