import { Link } from "react-router-dom";
import { ImageIcon, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GUEST_STATUS, money, niceDate } from "@/lib/guestBooking";

const PAYABLE = ["awaiting_payment", "quote_sent"];

export default function GuestBookingCard({ booking: b, upcoming, onTicket }) {
  const st = GUEST_STATUS[b.status];
  return (
    <article className="flex gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted sm:h-24 sm:w-28">
        {b.photo_url ? <img src={b.photo_url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageIcon className="h-6 w-6" /></div>}
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="truncate font-bold">{b.space_name}</h3>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.tag}`}>{st.label}</span>
        </div>
        <p className="text-sm">{niceDate(b.date)} · <span className="tabular-nums">{b.start}–{b.end}</span></p>
        <p className="text-xs text-muted-foreground">{b.booking_number}{b.total_gross ? ` · ${money(b.total_gross)} כולל מע״מ` : ""}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild size="sm" variant={PAYABLE.includes(b.status) && upcoming ? "default" : "outline"} className="h-9 rounded-lg">
            <Link to={`/book/${b.token}`}>{PAYABLE.includes(b.status) && upcoming ? "לתשלום" : "פרטים וניהול"}</Link>
          </Button>
          {upcoming && b.can_ticket && <Button size="sm" variant="outline" className="h-9 rounded-lg" onClick={() => onTicket(b)}><Wrench />קריאת שירות</Button>}
        </div>
      </div>
    </article>
  );
}