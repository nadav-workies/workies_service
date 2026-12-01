import { Check, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { priceLabel } from "@/lib/guestBooking";
import PhotoCarousel from "@/components/guest-booking/PhotoCarousel";

// Space strip for switching, photos, and what the space offers.
export default function SpaceInfo({ space, spaces, onSwitch }) {
  const images = space.images?.length ? space.images : [space.photo_url].filter(Boolean);
  return (
    <div className="space-y-4">
      {spaces.length > 1 && (
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {spaces.map((s) => (
            <button key={s.id} type="button" onClick={() => s.id !== space.id && onSwitch(s)} aria-current={s.id === space.id}
              className={cn("flex h-10 shrink-0 items-center gap-2 rounded-full border pe-3 ps-1 text-sm", s.id === space.id ? "border-foreground bg-foreground font-semibold text-background" : "border-border bg-card")}>
              {s.photo_url ? <img src={s.photo_url} alt="" className="h-8 w-8 rounded-full object-cover" /> : <span className="h-8 w-8 rounded-full bg-muted" />}
              {s.name}
            </button>
          ))}
        </div>
      )}
      <PhotoCarousel images={images} name={space.name} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{space.name}</h1>
          {space.capacity ? <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-4 w-4" />עד {space.capacity} משתתפים</p> : null}
        </div>
        <p className="shrink-0 rounded-xl bg-primary/10 px-3 py-2 text-sm font-bold text-primary">{priceLabel(space)}</p>
      </div>
      {space.description && <p className="text-sm leading-relaxed text-muted-foreground">{space.description}</p>}
      {space.amenities?.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {space.amenities.map((a) => <li key={a} className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs"><Check className="h-3.5 w-3.5 text-primary" />{a}</li>)}
        </ul>
      )}
    </div>
  );
}