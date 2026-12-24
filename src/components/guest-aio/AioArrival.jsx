import { CalendarPlus, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadIcs, wazeUrl } from "@/lib/guestAio";

const action = "h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-6";

// How to get there, and a calendar file for the booking.
export default function AioArrival({ booking, contact, texts }) {
  const address = contact?.address;
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h2 className="text-lg font-bold">הוראות הגעה</h2>
      {address && <p className="font-medium">{address}</p>}
      {texts.guestArrivalInfo && <p className="whitespace-pre-line text-sm text-muted-foreground">{texts.guestArrivalInfo}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        {address && (
          <Button asChild variant="outline" className={action}>
            <a href={wazeUrl(address)} target="_blank" rel="noreferrer"><Navigation />ניווט ב-Waze</a>
          </Button>
        )}
        {booking.start && booking.end && (
          <Button type="button" variant="outline" className={action} onClick={() => downloadIcs(booking, address)}><CalendarPlus />הוספה ליומן</Button>
        )}
      </div>
    </section>
  );
}