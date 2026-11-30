import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FIELD, creditsLabel } from "@/lib/roomBooking";

const REASONS = ["המועד אינו זמין", "החלל אינו מתאים לבקשה", "חסרים פרטים בהזמנה", "אחר"];

export default function BookingActions({ b, statusKey, busy, act }) {
  const [mode, setMode] = useState(null);
  const [reason, setReason] = useState(REASONS[0]);
  const [other, setOther] = useState("");
  const finalReason = reason === "אחר" ? other.trim() : reason;
  const done = (ok) => ok && setMode(null);

  if (mode === "reject") {
    return (
      <div className="w-full flex flex-col sm:flex-row gap-2">
        <label htmlFor={`rj-${b.id}`} className="sr-only">סיבת הדחייה</label>
        <select id={`rj-${b.id}`} className={FIELD} value={reason} onChange={(e) => setReason(e.target.value)}>
          {REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        {reason === "אחר" && <input aria-label="פירוט הסיבה" className={FIELD} placeholder="פירוט הסיבה" maxLength={300} value={other} onChange={(e) => setOther(e.target.value)} />}
        <Button variant="destructive" className="h-11 shrink-0" disabled={busy || !finalReason} onClick={async () => done(await act("decide", { approve: false, reason: finalReason }, "ההזמנה נדחתה, והודעה נשלחה למזמין/ה"))}>דחיית ההזמנה</Button>
        <Button variant="ghost" className="h-11 shrink-0" onClick={() => setMode(null)}>חזרה</Button>
      </div>
    );
  }
  if (mode === "cancel") {
    return (
      <div className="w-full flex flex-col sm:flex-row sm:items-center gap-2">
        <p className="text-sm sm:flex-1">לבטל את ההזמנה? המועד ישתחרר ביומן{b.payment_method === "credits" && b.credits ? `, ו${creditsLabel(b.credits)} יחזרו ליתרה` : ""}.</p>
        <Button variant="destructive" className="h-11 shrink-0" disabled={busy} onClick={async () => done(await act("cancel", { scope: "one" }, "ההזמנה בוטלה"))}>ביטול ההזמנה</Button>
        <Button variant="ghost" className="h-11 shrink-0" onClick={() => setMode(null)}>חזרה</Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      {statusKey === "pending_approval" && <Button className="h-11" disabled={busy} onClick={() => act("decide", { approve: true }, "ההזמנה אושרה")}>אישור</Button>}
      {statusKey === "pending_approval" && <Button variant="outline" className="h-11" onClick={() => setMode("reject")}>דחייה</Button>}
      {statusKey === "awaiting_payment" && <Button className="h-11" disabled={busy} onClick={() => act("mark_paid", {}, "ההזמנה סומנה כשולמה ואושרה")}>סימון כשולם</Button>}
      {["awaiting_payment", "confirmed"].includes(statusKey) && <Button variant="outline" className="h-11" onClick={() => setMode("cancel")}>ביטול</Button>}
    </div>
  );
}