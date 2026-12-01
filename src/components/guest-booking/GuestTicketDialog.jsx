import { useState } from "react";
import { Clock, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { QUICK_TICKET_LIST } from "@/lib/quickTickets";
import { generateTicketNumber } from "@/lib/slaUtils";
import { slaFields } from "@/lib/ticketSla";
import { GUEST_FIELD, niceDate } from "@/lib/guestBooking";

// The same topics and SLA times as an office customer, for a room in the customer's own booking.
const ROOM_TOPICS = [1, 10, 2, 4, 5, 6, 7, 8];
const TOPICS = [...QUICK_TICKET_LIST.filter((q) => ROOM_TOPICS.includes(q.id)),
  { id: "manual", ticket_type: "קריאה אחרת", area: "חדר ישיבות", priority: "רגילה", sla_minutes: null, sla_label: "" }];

export default function GuestTicketDialog({ booking, bookings, account, onClose, onDone }) {
  const [token, setToken] = useState(booking.token);
  const [topic, setTopic] = useState(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (account.preview) return setError("במצב צפייה כלקוח מזדמן הקריאה לא נשמרת.");
    const b = bookings.find((x) => x.token === token);
    const opened = new Date();
    const name = account.profile.name || b.customer_name;
    setBusy(true); setError("");
    try {
      const ticket = await base44.entities.ServiceTicket.create({
        ticket_number: generateTicketNumber(), ticket_type: topic.ticket_type, quick_ticket_id: topic.id === "manual" ? null : topic.id,
        area: topic.area, priority: topic.priority, sla_label: topic.sla_label, ...slaFields(opened, topic.sla_minutes, topic.priority),
        customer_name: name, phone: account.profile.phone, email: account.email,
        room_label: b.space_name, room_area: "חדרי ישיבות", location_type: "guest", status: "פתוחה",
        issue_description: text || topic.ticket_type, notes: `הזמנה ${b.booking_number} · ${b.date} ${b.start}–${b.end}`,
        opened_at: opened.toISOString(), opened_at_ms: opened.getTime(), source_system: "Base44-ServiceTickets", aio_ready: true,
        created_by: account.email, created_by_name: name,
        update_history: [{ date: opened.toISOString(), action: "קריאה נפתחה", user: name || "לקוח", note: "" }],
      });
      base44.functions.invoke("ticketNotifications", { action: "ticket_created", ticket }).catch(() => {});
      onDone(ticket);
    } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir="rtl" className="max-h-[92dvh] max-w-md overflow-y-auto">
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle>קריאת שירות</DialogTitle>
          <DialogDescription>הקריאה מגיעה לצוות Workies ומשויכת לחדר שהזמנת.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-medium">החדר
            <select className={GUEST_FIELD} value={token} onChange={(e) => setToken(e.target.value)}>
              {bookings.map((b) => <option key={b.token} value={b.token}>{b.space_name} · {niceDate(b.date)} · {b.start}</option>)}
            </select>
          </label>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">במה מדובר?</p>
            <div className="grid grid-cols-2 gap-2">
              {TOPICS.map((t) => (
                <button key={t.id} type="button" onClick={() => setTopic(t)} aria-pressed={topic?.id === t.id}
                  className={cn("rounded-xl border p-2.5 text-right text-sm transition", topic?.id === t.id ? "border-primary bg-accent font-semibold" : "border-border bg-card hover:border-primary")}>
                  {t.ticket_type}
                  {t.sla_label && <span className="mt-0.5 flex items-center gap-1 text-xs font-normal text-muted-foreground"><Clock className="h-3 w-3" />{t.sla_label}</span>}
                </button>
              ))}
            </div>
          </div>
          <label className="block space-y-1.5 text-sm font-medium">{topic?.id === "manual" ? "מה קרה?" : "פרטים נוספים (לא חובה)"}
            <textarea required={topic?.id === "manual"} maxLength={1000} rows={3} className={`${GUEST_FIELD} h-auto py-3`} value={text} onChange={(e) => setText(e.target.value)} placeholder="למשל: המסך לא נדלק" />
          </label>
          {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy || !topic} className="h-12 w-full rounded-xl text-base font-semibold">{busy && <Loader2 className="animate-spin" />}שליחת הקריאה</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}