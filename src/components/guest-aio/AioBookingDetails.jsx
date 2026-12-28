import { Mail, Phone } from "lucide-react";
import AioTimeRange from "@/components/guest-aio/AioTimeRange";
import { clock, money, showDate } from "@/lib/guestAio";

const Row = ({ label, children }) => (
  <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 break-words text-left font-semibold">{children}</dd></div>
);
const link = "flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted";

// The booking as the server holds it, and how to reach the team to change or cancel it.
export default function AioBookingDetails({ booking, contact }) {
  const closed = ["cancelled", "completed"].includes(booking.status);
  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold">פרטי ההזמנה</h2>
        {booking.statusLabel && <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{booking.statusLabel}</span>}
        {booking.test && <span className="rounded-full border border-dashed border-foreground/50 px-3 py-1 text-xs">הזמנת ניסיון</span>}
      </div>
      <dl className="space-y-2 text-sm">
        {booking.bookingNumber && <Row label="מספר הזמנה"><span dir="ltr">{booking.bookingNumber}</span></Row>}
        <Row label="חדר או משרד">{booking.spaceName}</Row>
        {booking.start && <Row label="תאריך"><span dir="ltr">{showDate(booking.start)}</span></Row>}
        {booking.start && booking.end && <Row label="שעות"><AioTimeRange start={clock(booking.start)} end={clock(booking.end)} /></Row>}
        {booking.participants ? <Row label="משתתפים">{booking.participants}</Row> : null}
        {booking.status !== "cancelled" && booking.price && <Row label="סה״כ כולל מע״מ"><span dir="ltr">{money(booking.price.total)}</span></Row>}
      </dl>
      {!closed && (contact?.phone || contact?.email) && (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-sm">לשינוי או ביטול פנו אלינו</p>
          <div className="flex flex-wrap gap-2">
            {contact.phone && <a href={`tel:${contact.phone}`} className={link}><Phone className="h-4 w-4" /><span dir="ltr">{contact.phone}</span></a>}
            {contact.email && <a href={`mailto:${contact.email}`} className={link}><Mail className="h-4 w-4" /><span dir="ltr" className="break-all">{contact.email}</span></a>}
          </div>
        </div>
      )}
    </section>
  );
}