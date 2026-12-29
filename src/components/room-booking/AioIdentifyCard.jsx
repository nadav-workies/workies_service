import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIELD, bookingApi } from "@/lib/roomBooking";
import { hasDevice, lastContact, portal, verifyCustomer } from "@/lib/customerSession";
import BookingEmailsToggle from "@/components/room-booking/BookingEmailsToggle";

// Identification against AIO by phone or email, then the code AIO emails. The start message is shown as AIO returns it.
export default function AioIdentifyCard({ expired, onDone }) {
  const [step, setStep] = useState("contact");
  const [contact, setContact] = useState(hasDevice() ? lastContact() : "");
  const [message, setMessage] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try { await fn(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const send = () => run(async () => { const res = hasDevice() ? await portal("start", { contact }) : await bookingApi("aio_start", { contact }); setMessage(res.message); setCode(""); setStep("code"); });
  const verify = () => run(async () => { 
    // The customer may have changed with the new code, so the page starts fresh with the right one.
    if (hasDevice()) { await verifyCustomer(contact.trim(), code); window.location.reload(); return; }
    await bookingApi("aio_verify", { contact, code });
    await onDone();
   });

  return (
    <section className="rounded-2xl border border-border bg-card p-4 md:p-5 space-y-4" aria-label="הזדהות להזמנת חדרי ישיבות">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent"><ShieldCheck className="h-5 w-5" /></span>
        <div className="min-w-0">
          <h2 className="font-bold">הזדהות להזמנת חדרי ישיבות</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {expired ? "ההזדהות הקודמת פגה. " : ""}
            מזינים את הטלפון או המייל שרשומים בכרטיס הלקוח. <b className="text-foreground">קוד האימות יישלח אל המייל.</b>
          </p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); step === "contact" ? send() : verify(); }} className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground">{step === "contact" ? "שלב 1 מתוך 2 · טלפון או מייל" : "שלב 2 מתוך 2 · קוד אימות"}</p>
        {step === "contact" ? (
          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="aio-contact" className="sr-only">טלפון או מייל</label>
            <input id="aio-contact" autoComplete="email" dir="ltr" maxLength={200} placeholder="050-1234567 או name@company.co.il" className={`${FIELD} sm:max-w-sm text-start`} value={contact} onChange={(e) => setContact(e.target.value)} />
            <Button type="submit" className="h-11 shrink-0" disabled={busy || contact.trim().length < 5}>{busy ? "שולח…" : "שליחת קוד אימות"}</Button>
          </div>
        ) : (
          <>
            {message && <p className="text-sm rounded-xl bg-accent p-3" role="status">{message}</p>}
            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="aio-code" className="sr-only">קוד אימות</label>
              <input id="aio-code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={8} placeholder="קוד מהמייל" autoFocus className={`${FIELD} sm:max-w-xs text-start tracking-widest`} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
              <Button type="submit" className="h-11 shrink-0" disabled={busy || code.length < 4}>{busy ? "מאמת…" : "אימות והתחברות"}</Button>
            </div>
            <div className="flex flex-wrap gap-x-4 text-sm">
              <button type="button" className="font-semibold underline py-2" disabled={busy} onClick={send}>שליחת קוד חדש</button>
              <button type="button" className="font-semibold underline py-2" disabled={busy} onClick={() => { setStep("contact"); setError(""); }}>החלפת טלפון או מייל</button>
            </div>
          </>
        )}
        {error && <p className="text-sm text-destructive font-medium" role="alert">{error}</p>}
      </form>
      <BookingEmailsToggle embedded />
    </section>
  );
}