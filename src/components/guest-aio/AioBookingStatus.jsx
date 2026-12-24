import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioCountdown from "@/components/guest-aio/AioCountdown";

const big = "h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-8";

// What the customer is told and offered in each state. Only the server's status decides.
function view(b, held, waitedOut) {
  switch (b.status) {
    case "confirmed": return { title: "ההזמנה אושרה", text: "האישור והחשבונית נשלחים למייל" };
    case "paid_review": return { title: "התשלום התקבל", text: "כשהצוות מאשר, תקבלו מייל" };
    case "processing": return waitedOut ? { title: "בודקים את התשלום", text: "האישור יגיע למייל. אין צורך לשלם שוב" } : { title: "בודקים את התשלום", spin: true };
    case "payment_opened": return { title: "שילמתם? אל תשלמו שוב", text: "האישור מגיע תוך דקה או שתיים, והמסך מתעדכן לבד", pay: "עוד לא שילמתי, לתשלום", quiet: true, clock: held };
    case "awaiting_payment":
      if (b.lastPaymentFailed) return { title: "התשלום לא עבר. לא בוצע חיוב", pay: "נסו שוב" };
      return held ? { title: "המועד שמור לכם", pay: "המשך לתשלום", clock: true } : { title: "המועד שוחרר", pay: "שמירת המועד שוב" };
    case "with_staff": return { title: "ההזמנה אצל הצוות, והם יחזרו אליכם" };
    case "cancelled":
    case "completed": return { title: b.statusLabel, fresh: true };
    default: return { title: b.statusLabel };
  }
}

export default function AioBookingStatus({ booking, now, waitedOut, paying, error, taken, onPay }) {
  const left = booking.holdExpiresAt ? new Date(booking.holdExpiresAt).getTime() - now : 0;
  const v = taken
    ? { title: "מישהו אחר תפס את המועד בינתיים. לא בוצע חיוב", other: true }
    : view(booking, left > 0, waitedOut);
  return (
    <section aria-live="polite" className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <h1 className="text-2xl font-extrabold tracking-tight">{v.title}</h1>
      {v.text && <p className="text-muted-foreground">{v.text}</p>}
      {v.spin && <Loader2 className="h-6 w-6 animate-spin text-primary" />}
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {v.pay && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button variant={v.quiet ? "outline" : "default"} disabled={paying} onClick={onPay} className={v.quiet ? "h-11 rounded-xl font-semibold" : big}>
            {paying ? <><Loader2 className="animate-spin" />פותחים את דף התשלום…</> : v.pay}
          </Button>
          {v.clock && <AioCountdown ms={left} />}
        </div>
      )}
      {v.other && <Button asChild className={big}><Link to="/book-new">בחירת מועד אחר</Link></Button>}
      {v.fresh && <Button asChild className={big}><Link to="/book-new">הזמנה חדשה</Link></Button>}
    </section>
  );
}