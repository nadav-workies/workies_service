import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIELD, bookingApi } from "@/lib/roomBooking";

// Identification against AIO: the phone on the customer card, then the code AIO emails to that contact.
export default function AioIdentifyCard({ expired, onDone }) {
  const [step, setStep] = useState("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try { await fn(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  const send = () => run(async () => { await bookingApi("aio_start", { phone }); setCode(""); setStep("code"); });
  const verify = () => run(async () => { await bookingApi("aio_verify", { phone, code }); await onDone(); });

  return (
    <section className="rounded-2xl border border-border bg-card p-4 md:p-5 space-y-4" aria-label="הזדהות להזמנת חדרי ישיבות">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent"><ShieldCheck className="h-5 w-5" /></span>
        <div className="min-w-0">
          <h2 className="font-bold">הזדהות להזמנת חדרי ישיבות</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {expired ? "ההזדהות הקודמת פגה. " : ""}
            מזדהים עם הטלפון שרשום בכרטיס הלקוח, וקוד אימות נשלח למייל ששמור שם. אחרי ההזדהות ההזמנות נכתבות ישירות ביומן AIO ומחויבות בקרדיטים של הלקוח.
          </p>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); step === "phone" ? send() : verify(); }} className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground">{step === "phone" ? "שלב 1 מתוך 2 · טלפון" : "שלב 2 מתוך 2 · קוד אימות"}</p>
        {step === "phone" ? (
          <div className="flex flex-col sm:flex-row gap-2">
            <label htmlFor="aio-phone" className="sr-only">טלפון</label>
            <input id="aio-phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="050-1234567" className={`${FIELD} sm:max-w-xs text-start`} value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Button type="submit" className="h-11 shrink-0" disabled={busy || phone.replace(/\D/g, "").length < 9}>{busy ? "שולח…" : "שליחת קוד אימות"}</Button>
          </div>
        ) : (
          <>
            <p className="text-sm rounded-xl bg-accent p-3" role="status">אם הטלפון {phone} רשום בכרטיס הלקוח, נשלח עכשיו קוד אימות למייל ששמור שם. הקוד תקף ל-10 דקות.</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="aio-code" className="sr-only">קוד אימות</label>
              <input id="aio-code" inputMode="numeric" autoComplete="one-time-code" dir="ltr" maxLength={8} placeholder="קוד מהמייל" autoFocus className={`${FIELD} sm:max-w-xs text-start tracking-widest`} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
              <Button type="submit" className="h-11 shrink-0" disabled={busy || code.length < 4}>{busy ? "מאמת…" : "אימות והתחברות"}</Button>
            </div>
            <div className="flex flex-wrap gap-x-4 text-sm">
              <button type="button" className="font-semibold underline py-2" disabled={busy} onClick={send}>שליחת קוד חדש</button>
              <button type="button" className="font-semibold underline py-2" disabled={busy} onClick={() => { setStep("phone"); setError(""); }}>החלפת טלפון</button>
            </div>
          </>
        )}
        {error && <p className="text-sm text-destructive font-medium" role="alert">{error}</p>}
      </form>
    </section>
  );
}