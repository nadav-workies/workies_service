import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioShell from "@/components/guest-aio/AioShell";
import AioBookingStatus from "@/components/guest-aio/AioBookingStatus";
import AioBookingDetails from "@/components/guest-aio/AioBookingDetails";
import AioArrival from "@/components/guest-aio/AioArrival";
import { workies, errorOf, useContent, useBooking, useNow, openPayment } from "@/lib/guestAio";

// While the payment is being checked the booking is read again, for a limited time.
const POLL = { processing: { every: 3000, until: 60_000 }, payment_opened: { every: 5000, until: 120_000 } };
const big = "mt-4 h-12 rounded-xl px-8 text-base font-semibold";

// After the payment page. The booking is read by the id in the address, and only its status decides what is shown.
export default function BookingResult() {
  const bookingId = useSearchParams()[0].get("booking");
  const content = useContent();
  const now = useNow();
  const [watch, setWatch] = useState({ status: null, at: 0 });
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);
  const [taken, setTaken] = useState(false);
  const query = useBooking(bookingId, (q) => {
    const current = q.state.data?.booking?.status;
    const poll = POLL[current];
    if (!poll) return false;
    return watch.status !== current || Date.now() - watch.at < poll.until ? poll.every : false;
  });
  const booking = query.data?.booking;
  const status = booking?.status;
  useEffect(() => { if (status) setWatch({ status, at: Date.now() }); }, [status]);

  // Every payment button is the same call. The server decides whether the slot can still be paid for.
  const pay = async () => {
    setPaying(true); setPayError(null);
    const res = await workies("pay", { bookingId });
    if (res.ok && res.data.paymentUrl) return openPayment(res.data.paymentUrl);
    setPaying(false);
    const code = res.data?.error?.code;
    if (res.ok || code === "RULE_VIOLATION") return query.refetch();
    if (code === "SLOT_TAKEN") return setTaken(true);
    setPayError(errorOf(res).message);
  };

  const { texts = {}, contact } = content.data || {};
  const waitedOut = !!POLL[status] && watch.status === status && now - watch.at >= POLL[status].until;
  let body;
  if (!bookingId || query.error?.code === "NOT_FOUND") {
    body = (
      <div className="rounded-2xl border border-border bg-card p-5">
        <p className="text-lg font-semibold">לא מצאנו את ההזמנה</p>
        <Button asChild className={big}><Link to="/book-new">להזמנה נוספת</Link></Button>
      </div>
    );
  } else if (booking) {
    body = (
      <div className="mx-auto max-w-xl space-y-5">
        <AioBookingStatus booking={booking} now={now} waitedOut={waitedOut} paying={paying} error={payError} taken={taken} onPay={pay} />
        <AioBookingDetails booking={booking} contact={contact} />
        {["confirmed", "paid_review"].includes(status) && <AioArrival booking={booking} contact={contact} texts={texts} />}
      </div>
    );
  } else if (query.error) {
    body = (
      <div className="rounded-2xl border border-border bg-card p-5">
        <p role="alert" className="text-destructive">{query.error.message}</p>
        <Button className={big} onClick={() => query.refetch()}>נסו שוב</Button>
      </div>
    );
  } else {
    body = <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  return <AioShell contact={contact} texts={texts}>{body}</AioShell>;
}