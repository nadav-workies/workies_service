import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { STATUS, PAYMENT, FIELD, bookingApi, dayLabel, ymd, creditsLabel } from "@/lib/roomBooking";

const today = ymd(new Date());
const TABS = [
  { key: "pending", label: "ממתינות לאישור", query: { status: "pending_approval" }, sort: "date" },
  { key: "upcoming", label: "מאושרות קרובות", query: { status: "confirmed", date: { $gte: today } }, sort: "date" },
  { key: "all", label: "כל ההזמנות", query: {}, sort: "-date" },
];

export default function ManageBookings() {
  const qc = useQueryClient();
  const [tab, setTab] = useState("upcoming");
  const [limit, setLimit] = useState(50);
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState("");
  const active = TABS.find((t) => t.key === tab);
  const { data, isLoading } = useQuery({
    queryKey: ["room-admin-bookings", tab, limit],
    queryFn: () => base44.entities.SpaceBooking.filter(active.query, { sort: active.sort, limit }),
  });
  const pending = useQuery({ queryKey: ["room-admin-bookings", "pending-count"], queryFn: () => base44.entities.SpaceBooking.count({ status: "pending_approval" }) });

  const run = async (action, payload, message) => {
    try {
      await bookingApi(action, payload);
      toast({ title: message });
      setRejecting(null);
      setReason("");
      qc.invalidateQueries({ queryKey: ["room-admin-bookings"] });
      qc.invalidateQueries({ queryKey: ["room-calendar"] });
    } catch (err) { toast({ title: err.message, variant: "destructive" }); }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.key} aria-pressed={tab === t.key} onClick={() => { setTab(t.key); setLimit(50); }}
            className={cn("h-10 px-4 rounded-full border text-sm font-medium", tab === t.key ? "bg-foreground text-background border-foreground" : "bg-card border-input text-muted-foreground")}>
            {t.label}{t.key === "pending" && pending.data ? ` · ${pending.data}` : ""}
          </button>
        ))}
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground py-6">טוען…</p> : !data.items.length ? (
        <p className="rounded-2xl bg-card border border-border p-8 text-center text-sm text-muted-foreground">אין הזמנות להצגה.</p>
      ) : data.items.map((b) => (
        <article key={b.id} className="rounded-2xl bg-card border border-border p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-bold tabular-nums">{b.booking_number}</span>
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS[b.status]?.cls)}>{STATUS[b.status]?.label}</span>
            <span className="font-semibold">{b.space_name}</span>
            <span className="tabular-nums">{dayLabel(b.date)} · {b.unit === "day" ? "יום שלם" : `${b.start}–${b.end}`}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {[b.account_name || "הזמנת צוות", b.user_name, b.title, b.credits ? creditsLabel(b.credits) : PAYMENT[b.payment_method], b.series_id && `סדרה ${b.series_index}/${b.series_count}`].filter(Boolean).join(" · ")}
          </p>
          {b.notes && <p className="text-sm">{b.notes}</p>}
          {rejecting === b.id ? (
            <div className="flex flex-col sm:flex-row gap-2">
              <label htmlFor={`rj-${b.id}`} className="sr-only">סיבת הדחייה</label>
              <input id={`rj-${b.id}`} className={FIELD} placeholder="סיבת הדחייה" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
              <Button variant="destructive" className="h-11 shrink-0" onClick={() => run("decide", { id: b.id, approve: false, reason }, "ההזמנה נדחתה")}>דחיית ההזמנה</Button>
              <Button variant="ghost" className="h-11 shrink-0" onClick={() => setRejecting(null)}>חזרה</Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {b.status === "pending_approval" && <Button className="h-11" onClick={() => run("decide", { id: b.id, approve: true }, "ההזמנה אושרה")}>אישור</Button>}
              {b.status === "pending_approval" && <Button variant="outline" className="h-11" onClick={() => setRejecting(b.id)}>דחייה</Button>}
              {b.status === "confirmed" && <Button variant="outline" className="h-11" onClick={() => run("cancel", { id: b.id, scope: "one" }, "ההזמנה בוטלה")}>ביטול ההזמנה</Button>}
            </div>
          )}
        </article>
      ))}
      {data?.has_more && <Button variant="outline" className="h-11" onClick={() => setLimit(limit + 50)}>הצגת הזמנות נוספות</Button>}
    </div>
  );
}