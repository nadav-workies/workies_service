import { Users, Clock, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const MODEL = { hourly: "לשעה", daily: "ליום", package: "לחבילה" };
const money = (n) => `₪${Number(n || 0).toLocaleString("he-IL")}`;

export default function SpaceCard({ space, onSelect }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="aspect-[16/10] overflow-hidden bg-muted">
        {space.photo_url
          ? <img src={space.photo_url} alt={space.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageIcon className="h-8 w-8" /></div>}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold leading-snug">{space.name}</h3>
          {space.requires_quote
            ? <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs font-semibold">בהצעת מחיר</span>
            : (
              <div className="shrink-0 text-left">
                <p className="text-lg font-bold">{money(space.base_price)}</p>
                <p className="text-xs text-muted-foreground">{MODEL[space.pricing_model]} + מע״מ</p>
              </div>
            )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {space.capacity ? <span className="flex items-center gap-1.5"><Users className="h-4 w-4" />עד {space.capacity}</span> : null}
          <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />מינימום {space.min_minutes || 60} דק׳</span>
        </div>
        {space.amenities?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {space.amenities.slice(0, 5).map((a) => <span key={a} className="rounded-full bg-muted px-2.5 py-1 text-xs">{a}</span>)}
          </div>
        )}
        <Button onClick={() => onSelect(space)} variant={space.requires_quote ? "outline" : "default"} className="mt-auto h-11 rounded-xl font-semibold">
          {space.requires_quote ? "בקשת הצעת מחיר" : "צפייה ובחירת שעות"}
        </Button>
      </div>
    </article>
  );
}