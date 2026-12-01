import { Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { priceLabel } from "@/lib/guestBooking";
import PhotoCarousel from "@/components/guest-booking/PhotoCarousel";
import AmenityList from "@/components/guest-booking/AmenityList";

// Space strip for switching, then the space's details beside its photo gallery.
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
      <div className="grid gap-5 rounded-2xl border border-border bg-card p-4 shadow-sm md:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
        <div className="order-2 min-w-0 space-y-4 lg:order-none">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">{space.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {space.capacity ? <span className="flex items-center gap-1.5"><Users className="h-4 w-4" />עד {space.capacity} משתתפים</span> : null}
              <span className={cn("rounded-full px-3 py-1 text-sm font-bold", space.requires_quote ? "bg-muted text-foreground" : "bg-accent text-accent-foreground")}>{priceLabel(space)}</span>
            </div>
          </div>
          {space.description && <p className="text-sm leading-relaxed text-muted-foreground">{space.description}</p>}
          <AmenityList space={space} />
        </div>
        <PhotoCarousel key={space.id} images={images} name={space.name} className="order-1 min-w-0 lg:order-none" />
      </div>
    </div>
  );
}