import { ImageIcon, Users } from "lucide-react";
import { priceLabel } from "@/lib/guestBooking";

// Quick visual browse of all spaces: swipe on phones, grid on larger screens.
export default function SpaceGallery({ spaces, onOpen }) {
  if (!spaces?.length) return null;
  return (
    <section className="mt-8" aria-label="החללים שלנו">
      <h2 className="mb-3 text-xl font-bold">החללים שלנו</h2>
      <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {spaces.map((s) => (
          <button key={s.id} type="button" onClick={() => onOpen(s)} className="group w-[72%] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card text-right shadow-sm transition hover:shadow-md sm:w-auto">
            <div className="aspect-[4/3] overflow-hidden bg-muted">
              {s.photo_url
                ? <img src={s.photo_url} alt={s.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageIcon className="h-8 w-8" /></div>}
            </div>
            <div className="p-3">
              <p className="truncate font-bold">{s.name}</p>
              <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                {s.capacity ? <><Users className="h-3.5 w-3.5 shrink-0" />עד {s.capacity} · </> : null}{priceLabel(s)}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}