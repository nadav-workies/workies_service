import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GUEST_FIELD, guestApi } from "@/lib/guestBooking";

const TIMES = Array.from({ length: 28 }, (_, i) => `${String(7 + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

// Cancel or move, from the customer's personal link. The server decides whether it is still allowed.
export default function ChangeBooking({ token, booking, onChanged }) {
  const [mode, setMode] = useState(null);
  const [date, setDate] = useState(booking.date);
  const [start, setStart] = useState(booking.start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

  if (!booking.can_change) {
    return <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">אפשר לבטל או להזיז עד 24 שעות לפני תחילת ההזמנה. לשינוי, פנו לצוות Workies{booking.contact ? `: ${booking.contact}` : "."}</p>;
  }
  const run = async (action, payload) => {
    setBusy(true); setError("");
    try { onChanged((await guestApi(action, { token, ...payload })).booking); setMode(null); }
    catch (e) { setError(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-3">
      {!mode && (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="h-11 rounded-xl" onClick={() => setMode("move")}>הזזת ההזמנה</Button>
          <Button variant="ghost" className="h-11 rounded-xl text-destructive hover:text-destructive" onClick={() => setMode("cancel")}>ביטול ההזמנה</Button>
        </div>
      )}
      {mode === "move" && (
        <form onSubmit={(e) => { e.preventDefault(); run("move", { date, start }); }} className="space-y-3 rounded-xl border border-border p-4">
          <p className="text-sm text-muted-foreground">בוחרים מועד חדש באותו חלל ולאותו משך. אם המחיר משתנה, הצוות ייצור קשר.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input type="date" required min={today} value={date} onChange={(e) => setDate(e.target.value)} className={GUEST_FIELD} aria-label="תאריך חדש" />
            <select value={start} onChange={(e) => setStart(e.target.value)} className={GUEST_FIELD} aria-label="שעת התחלה חדשה">{TIMES.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy} className="h-11 rounded-xl">{busy && <Loader2 className="animate-spin" />}שמירת המועד החדש</Button>
            <Button type="button" variant="ghost" className="h-11 rounded-xl" onClick={() => setMode(null)}>סגירה</Button>
          </div>
        </form>
      )}
      {mode === "cancel" && (
        <div className="space-y-3 rounded-xl border border-destructive/40 p-4">
          <p className="text-sm">לבטל את ההזמנה? המועד ישוחרר, וההחזר הכספי יטופל על ידי הצוות.</p>
          <div className="flex gap-2">
            <Button variant="destructive" disabled={busy} className="h-11 rounded-xl" onClick={() => run("cancel")}>{busy && <Loader2 className="animate-spin" />}כן, לבטל</Button>
            <Button variant="ghost" className="h-11 rounded-xl" onClick={() => setMode(null)}>לא</Button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}