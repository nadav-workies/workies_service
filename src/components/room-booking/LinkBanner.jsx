import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FIELD, bookingApi } from "@/lib/roomBooking";

// Shown to a signed-in user whose account is not yet matched to a customer.
export default function LinkBanner({ me, onSent }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (me.kind === "pending") {
    return (
      <div className="rounded-2xl border border-border bg-accent p-4" role="status">
        <p className="font-bold">בקשת השיוך ממתינה לאישור</p>
        <p className="text-sm mt-1">ביקשת שיוך ל״{me.request?.text}״. צוות השירות מאשר בדרך כלל עד יום עסקים. אחרי האישור אפשר להזמין חדרים על חשבון הקרדיטים.</p>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try { await bookingApi("request_link", { text }); onSent(); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <div>
        <p className="font-bold">{me.kind === "rejected" ? "בקשת השיוך לא אושרה" : "כדי להזמין חדר צריך לשייך את החשבון ללקוח"}</p>
        <p className="text-sm text-muted-foreground mt-1">
          {me.kind === "rejected" && me.request?.reason ? `${me.request.reason}. ` : ""}
          לא מצאנו את כתובת המייל שלך ברשימת הלקוחות. כתבו את שם החברה או את מספר המשרד, וצוות השירות יאשר את השיוך.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <label htmlFor="rb-link" className="sr-only">שם החברה או מספר המשרד</label>
        <input id="rb-link" value={text} onChange={(e) => setText(e.target.value)} maxLength={150} placeholder="שם החברה או מספר המשרד" className={FIELD} />
        <Button type="submit" className="h-11 shrink-0" disabled={saving || text.trim().length < 2}>שליחת בקשת שיוך</Button>
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </form>
  );
}