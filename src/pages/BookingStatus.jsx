import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Hourglass, CreditCard, XCircle, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import BookShell from "@/components/guest-booking/BookShell";
import SummaryCard from "@/components/guest-booking/SummaryCard";
import ChangeBooking from "@/components/guest-booking/ChangeBooking";
import { guestApi } from "@/lib/guestBooking";

const VIEW = {
  confirmed: { icon: CheckCircle2, tone: "text-emerald-600", title: "ההזמנה אושרה", text: "חשבונית מס תישלח אליך במייל." },
  paid_pending_approval: { icon: Hourglass, tone: "text-amber-600", title: "קיבלנו את התשלום", text: "נאשר את ההזמנה תוך זמן קצר ונשלח הודעה במייל." },
  awaiting_payment: { icon: CreditCard, tone: "text-primary", title: "ההזמנה ממתינה לתשלום", text: "החלל שמור עבורך לזמן קצר. ההזמנה תאושר רק אחרי שהתשלום יתקבל." },
  quote_sent: { icon: CreditCard, tone: "text-primary", title: "הצעת המחיר מוכנה", text: "אלה הפרטים והמחיר. אחרי התשלום נאשר את ההזמנה." },
  quote_requested: { icon: Hourglass, tone: "text-amber-600", title: "הבקשה התקבלה", text: "נחזור אליך במייל עם הצעת מחיר וקישור לתשלום." },
  expired: { icon: XCircle, tone: "text-muted-foreground", title: "ההזמנה לא שולמה", text: "פג הזמן שבו החלל נשמר. אם המועד עדיין פנוי, אפשר לנסות שוב." },
  cancelled_refund_pending: { icon: XCircle, tone: "text-muted-foreground", title: "ההזמנה בוטלה", text: "ההחזר הכספי יטופל על ידי הצוות." },
  refunded: { icon: XCircle, tone: "text-muted-foreground", title: "ההזמנה בוטלה", text: "ההחזר הכספי בוצע." },
  cancelled: { icon: XCircle, tone: "text-muted-foreground", title: "ההזמנה בוטלה", text: "המועד שוחרר ביומן." },
};
const PAYABLE = ["awaiting_payment", "quote_sent", "expired"];

export default function BookingStatus() {
  const { token } = useParams();
  const qc = useQueryClient();
  const paymentId = new URLSearchParams(window.location.search).get("OG-PaymentID");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = ["guest-status", token];
  const { data, isLoading, isError } = useQuery({
    queryKey: key, retry: false,
    queryFn: () => guestApi("status", { token, payment_id: paymentId }),
    // After returning from the payment page, keep asking until the server has verified the payment.
    refetchInterval: (q) => (paymentId && q.state.data?.booking.status === "awaiting_payment" && q.state.dataUpdateCount < 12 ? 5000 : false),
  });
  useEffect(() => {
    if (!isError) return;
    const meta = Object.assign(document.createElement("meta"), { name: "prerender-status-code", content: "404" });
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [isError]);

  if (isLoading) return <BookShell><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></BookShell>;
  if (isError) return <BookShell><h1 className="text-2xl font-bold">ההזמנה לא נמצאה</h1><p className="mt-2 text-muted-foreground">הקישור אינו תקין. <Link to="/book" className="underline">להזמנה חדשה</Link></p></BookShell>;

  const b = data.booking;
  const v = VIEW[b.status];
  const pay = async () => {
    setBusy(true); setError("");
    try {
      const res = await guestApi("checkout", { token });
      if (res.payment_url) { window.location.href = res.payment_url; return; }
      qc.setQueryData(key, { ...data, booking: res.booking, payment_ready: res.payment_ready });
    } catch (e) { setError(e.message); }
    setBusy(false);
  };

  return (
    <BookShell>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8">
          <v.icon className={`h-12 w-12 ${v.tone}`} />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">{v.title}</h1>
            <p className="mt-2 text-muted-foreground">{v.text}</p>
            <p className="mt-3 text-sm text-muted-foreground">מספר הזמנה: <span className="font-semibold text-foreground">{b.booking_number}</span></p>
          </div>
          {PAYABLE.includes(b.status) && (data.payment_ready ? (
            <Button onClick={pay} disabled={busy} className="h-12 rounded-xl px-8 text-base font-semibold">
              {busy ? <Loader2 className="animate-spin" /> : <Lock />}{b.status === "expired" ? "לנסות שוב" : "מעבר לתשלום מאובטח"}
            </Button>
          ) : <p className="rounded-xl bg-muted p-4 text-sm">התשלום המקוון עדיין לא פעיל. צוות Workies ייצור קשר להסדרת התשלום{b.contact ? `: ${b.contact}` : "."}</p>)}
          {paymentId && b.status === "awaiting_payment" && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />בודקים את התשלום…</p>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {["confirmed", "paid_pending_approval"].includes(b.status) && <ChangeBooking token={token} booking={b} onChanged={(booking) => qc.setQueryData(key, { ...data, booking })} />}
          {["cancelled", "refunded", "cancelled_refund_pending"].includes(b.status) && <Button asChild variant="outline" className="h-11 rounded-xl"><Link to="/book">הזמנה חדשה</Link></Button>}
        </section>
        <SummaryCard title={b.space_name} date={b.date} start={b.start} end={b.end} people={b.people_count} data={b} quoteOnly={b.status === "quote_requested"} />
      </div>
    </BookShell>
  );
}