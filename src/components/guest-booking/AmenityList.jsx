import { AirVent, Check, Coffee, Monitor, PenLine, Projector, Speaker, Video, Wifi, Armchair } from "lucide-react";

const ICONS = [
  [/אינטרנט|wifi|אלחוטי/i, Wifi], [/מיזוג/, AirVent], [/מקרן/, Projector], [/מסך|טלוויזיה/, Monitor],
  [/וידאו|זום|zoom/i, Video], [/לוח/, PenLine], [/קפה|תה|מים/, Coffee], [/הגברה|רמקול|מיקרופון/, Speaker], [/עמד|כיסא|ישיבה/, Armchair],
];
const iconFor = (text) => (ICONS.find(([re]) => re.test(text)) || [null, Check])[1];

// What the space includes: its listed amenities and any add-ons that come free with it.
export default function AmenityList({ space }) {
  const items = [...new Set([...(space.amenities || []), ...(space.addons || []).filter((a) => a.pricing === "included").map((a) => a.name)])];
  if (!items.length) return null;
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-bold">מה כלול</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        {items.map((a) => {
          const Icon = iconFor(a);
          return (
            <li key={a} className="flex min-w-0 items-center gap-2 text-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Icon className="h-4 w-4" /></span>
              <span className="min-w-0">{a}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}