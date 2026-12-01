import { CalendarDays, Clock, Users } from "lucide-react";
import { money, niceDate } from "@/lib/guestBooking";

// Shows amounts exactly as the server calculated them.
export default function SummaryCard({ title, photo, date, start, end, people, data, quoteOnly, children }) {
  return (
    <aside className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:sticky lg:top-6">
      {photo && <img src={photo} alt={title} className="aspect-[16/9] w-full object-cover" />}
      <div className="p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
        <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />{niceDate(date)}</li>
        <li className="flex items-center gap-2"><Clock className="h-4 w-4" />{quoteOnly ? "שעות לתיאום בהצעה" : start && end ? `${start}–${end}` : "…"}</li>
        {people ? <li className="flex items-center gap-2"><Users className="h-4 w-4" />{people} משתתפים</li> : null}
      </ul>
      {quoteOnly ? (
        <p className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">החלל הזה מוזמן בהצעת מחיר. נחזור אליך עם מחיר וקישור לתשלום.</p>
      ) : data ? (
        <div className="mt-4 border-t border-border pt-4 text-sm">
          <ul className="space-y-2">
            {data.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span>{l.name}{l.quantity !== 1 && <span className="text-muted-foreground"> × {l.quantity}</span>}</span>
                <span className="shrink-0 tabular-nums">{l.net ? money(l.net) : "כלול"}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-border pt-4">
            <div className="flex justify-between text-muted-foreground"><dt>סה״כ לפני מע״מ</dt><dd className="tabular-nums">{money(data.total_net)}</dd></div>
            <div className="flex justify-between text-muted-foreground"><dt>מע״מ 18%</dt><dd className="tabular-nums">{money(data.total_vat)}</dd></div>
            <div className="flex justify-between pt-1 text-lg font-bold"><dt>סה״כ לתשלום</dt><dd className="tabular-nums">{money(data.total_gross)}</dd></div>
          </dl>
        </div>
      ) : (
        <p className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">מחשב מחיר…</p>
      )}
      {children}
      </div>
    </aside>
  );
}