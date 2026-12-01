import { useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GUEST_FIELD, guestApi, niceDate } from "@/lib/guestBooking";

// A service call for one of the customer's own booked rooms.
export default function GuestTicketDialog({ booking, bookings, onClose, onDone }) {
  const [token, setToken] = useState(booking.token);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const { ticket } = await guestApi("ticket", { token, description: text });
      base44.functions.invoke("ticketNotifications", { action: "ticket_created", ticket }).catch(() => {});
      onDone(ticket);
    } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="landing-font max-w-md">
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle>קריאת שירות</DialogTitle>
          <DialogDescription>הקריאה מגיעה לצוות Workies ומשויכת לחדר שהזמנת.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">לאיזו הזמנה?
            <select className={GUEST_FIELD} value={token} onChange={(e) => setToken(e.target.value)}>
              {bookings.map((b) => <option key={b.token} value={b.token}>{b.space_name} · {niceDate(b.date)} · {b.start}</option>)}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm font-medium">במה אפשר לעזור?
            <textarea required minLength={3} maxLength={1000} rows={4} className={`${GUEST_FIELD} h-auto py-3`} value={text} onChange={(e) => setText(e.target.value)} placeholder="למשל: המסך לא נדלק, צריך עוד כיסאות" />
          </label>
          {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl text-base font-semibold">{busy && <Loader2 className="animate-spin" />}שליחת הקריאה</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}