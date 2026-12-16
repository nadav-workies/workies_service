import { Users, DoorOpen, ArrowLeft } from "lucide-react";
import { creditsLabel } from "@/lib/roomBooking";

// The quickest way to book: one card per bookable room, a tap opens the booking form with the room's gallery.
export default function RoomCards({ spaces, onBook }) {
  const rooms = spaces.filter((s) => s.tenant_self_booking && s.booking_mode !== "quote_only");
  if (!rooms.length) return null;

  return (
    <section aria-label="הזמנת חדר" className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">הזמנת חדר</h2>
          <p className="text-xs text-muted-foreground">בוחרים חדר, רואים תמונות, קובעים מועד.</p>
        </div>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 xl:grid-cols-4">
        {rooms.map((s) => {
          const rate = s.aio_rate ?? (s.credits_eligible ? s.credit_rate : null);
          return (
            <button key={s.id} type="button" onClick={() => onBook(s)}
              className="group w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card text-start transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-[45%] md:w-auto">
              <div className="relative aspect-[4/3] bg-muted">
                {s.images?.[0]
                  ? <img src={s.images[0]} alt={s.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                  : <div className="grid h-full place-items-center text-muted-foreground"><DoorOpen className="h-8 w-8" /></div>}
                {s.images?.length > 1 && <span className="absolute bottom-2 left-2 rounded-full bg-secondary/90 px-2 py-0.5 text-xs text-secondary-foreground">{s.images.length} תמונות</span>}
              </div>
              <div className="space-y-2 p-3">
                <p className="truncate font-semibold">{s.name}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {s.capacity ? <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />עד {s.capacity}</span> : null}
                  {rate != null && <span>{creditsLabel(rate)} לשעה</span>}
                </div>
                <span className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
                  להזמנה<ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}