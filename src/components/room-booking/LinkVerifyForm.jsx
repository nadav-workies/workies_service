import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FIELD, bookingApi } from "@/lib/roomBooking";

// Two steps on the same screen: email or phone, checked against AIO; then the code emailed to the linked address.
export default function LinkVerifyForm({ onDone }) {
  const [contact, setContact] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const run = async (kind, fn) => {
    setError("");
    setBusy(kind);
    try { await fn(); } catch (err) { setError(err.message); } finally { setBusy(""); }
  };
  const send = (e) => {
    e?.preventDefault();
    run("send", async () => { const res = await bookingApi("link_start", { contact }); setSentTo(res.email); setCode(""); });
  };
  const verify = (e) => {
    e.preventDefault();
    run("verify", async () => { await bookingApi("link_verify", { code }); onDone(); });
  };

  if (!sentTo) {
    return (
      <form onSubmit={send} className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="rb-contact" className="sr-only">מייל או טלפון</label>
        <input id="rb-contact" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={150} dir="ltr" placeholder="מייל או טלפון" className={`${FIELD} text-right`} autoComplete="email" />
        <Button type="submit" className="h-11 shrink-0" disabled={!!busy || contact.trim().length < 5}>
          {busy === "send" && <Loader2 className="animate-spin" />}{busy === "send" ? "בודקים במערכת…" : "שליחת קוד אימות"}
        </Button>
        {error && <p className="text-sm text-destructive sm:basis-full" role="alert">{error}</p>}
      </form>
    );
  }

  return (
    <form onSubmit={verify} className="space-y-3">
      <p className="flex items-center gap-2 text-sm" role="status"><MailCheck className="w-4 h-4 text-emerald-700 shrink-0" />מצאנו את הלקוח. שלחנו קוד בן 6 ספרות אל <b dir="ltr">{sentTo}</b>.</p>
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="rb-code" className="sr-only">קוד אימות</label>
        <input id="rb-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" dir="ltr" placeholder="000000" className={`${FIELD} text-center tracking-[0.4em] font-bold`} />
        <Button type="submit" className="h-11 shrink-0" disabled={!!busy || code.length !== 6}>
          {busy === "verify" && <Loader2 className="animate-spin" />}אימות ושליחת הבקשה
        </Button>
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-4 text-sm">
        <button type="button" className="underline disabled:opacity-50" disabled={!!busy} onClick={() => send()}>{busy === "send" ? "שולחים…" : "שליחת קוד חדש"}</button>
        <button type="button" className="underline disabled:opacity-50" disabled={!!busy} onClick={() => { setSentTo(""); setError(""); }}>שינוי מייל או טלפון</button>
      </div>
    </form>
  );
}