import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIELD } from "@/lib/roomBooking";
import { portal, verifyCustomer, lastContact } from "@/lib/customerSession";

// The only sign-in of an existing customer: phone or email, then the code that arrives by email.
export default function CustomerIdentify({ onDone }) {
  const [step, setStep] = useState("contact");
  const [contact, setContact] = useState(lastContact);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const send = () => run(async () => { const res = await portal("start", { contact }); setMessage(res.message); setCode(""); setStep("code"); });
  const verify = () => run(async () => { await verifyCustomer(contact.trim(), code); await onDone(); });

  return (
    <form dir="rtl" className="space-y-4 text-right" onSubmit={(e) => { e.preventDefault(); if (step === "contact") send(); else verify(); }}>
      {step === "contact" ? (
        <>
          <label className="block space-y-1.5 text-sm font-semibold">טלפון או מייל
            <input autoFocus dir="ltr" autoComplete="email" maxLength={150} placeholder="050-1234567 / name@company.co.il" className={`${FIELD} h-12 font-normal`} value={contact} onChange={(e) => setContact(e.target.value)} />
          </label>
          <p className="flex items-start gap-2 rounded-xl bg-accent p-3 text-sm text-accent-foreground"><MailCheck className="mt-0.5 h-4 w-4 shrink-0" />קוד האימות נשלח למייל שרשום בכרטיס הלקוח, גם כשמזדהים עם טלפון.</p>
          <Button type="submit" className="h-12 w-full text-base" disabled={busy || contact.trim().length < 5}>{busy && <Loader2 className="animate-spin" />}שליחת קוד</Button>
        </>
      ) : (
        <>
          <p role="status" className="rounded-xl bg-accent p-3 text-sm text-accent-foreground">{message}</p>
          <label className="block space-y-1.5 text-sm font-semibold">הקוד מהמייל
            <input autoFocus dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={8} className={`${FIELD} h-12 text-center text-xl tracking-[0.4em]`} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          </label>
          <Button type="submit" className="h-12 w-full text-base" disabled={busy || code.length < 4}>{busy && <Loader2 className="animate-spin" />}כניסה</Button>
          <div className="flex justify-between text-sm">
            <button type="button" className="min-h-11 font-semibold underline underline-offset-4" disabled={busy} onClick={send}>שליחת קוד חדש</button>
            <button type="button" className="min-h-11 font-semibold underline underline-offset-4" disabled={busy} onClick={() => { setStep("contact"); setError(""); }}>החלפת טלפון או מייל</button>
          </div>
        </>
      )}
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">{error}</p>}
    </form>
  );
}
