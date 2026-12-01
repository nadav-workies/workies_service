import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD } from "@/lib/roomBooking";
import { CARD, TAG, fullDate, stamp, shekel } from "@/lib/bookingAdmin";
import { GUEST_STATUS, guestAdminApi } from "@/lib/guestBooking";

export default function GuestBookingRow({ booking: b, onChanged }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [price, setPrice] = useState("");
  const [reason, setReason] = useState("");
  const st = GUEST_STATUS[b.status] || { label: b.status, tag: "bg-muted" };
  const run = async (action, payload = {}, done) => {
    setBusy(true);
    try { await guestAdminApi(action, { id: b.id, ...payload }); toast({ title: done }); onChanged(); }
    catch (e) { toast({ title: e.message, variant: "destructive" }); }
    setBusy(false);
  };
  const canReject = ["paid_pending_approval", "quote_requested", "quote_sent", "awaiting_payment"].includes(b.status);

  return (
    <article className={cn(CARD, "overflow-hidden")}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full p-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-right">
        <span className="font-bold">{b.booking_number}</span>
        <span className={cn(TAG, st.tag)}>{st.label}</span>
        <span className="text-sm">{b.space_name} · {fullDate(b.date)} · {b.start}–{b.end}</span>
        <span className="text-sm text-muted-foreground">{b.customer_name}</span>
        <span className="ms-auto text-sm font-semibold tabular-nums">{b.total_gross ? `${shekel(b.total_gross)} כולל מע״מ` : "ללא מחיר"}</span>
        <ChevronDown className={cn("w-4 h-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="border-t border-border p-4 space-y-4 text-sm">
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div><dt className="text-xs text-muted-foreground">מייל</dt><dd dir="ltr" className="text-right break-all">{b.customer_email}</dd></div>
            <div><dt className="text-xs text-muted-foreground">טלפון</dt><dd dir="ltr" className="text-right">{b.customer_phone}</dd></div>
            <div><dt className="text-xs text-muted-foreground">ת.ז. / ח.פ.</dt><dd>{b.customer_id_number}</dd></div>
            <div><dt className="text-xs text-muted-foreground">משתתפים</dt><dd>{b.people_count || "לא צוין"}</dd></div>
            {b.utm && <div><dt className="text-xs text-muted-foreground">מקור</dt><dd dir="ltr" className="text-right break-all">{[b.utm.source, b.utm.medium, b.utm.campaign].filter(Boolean).join(" / ")}</dd></div>}
            {b.paid_at && <div><dt className="text-xs text-muted-foreground">שולם</dt><dd>{stamp(b.paid_at)} · Sumit {b.payment_external_id}</dd></div>}
            {b.terms_accepted_at && <div><dt className="text-xs text-muted-foreground">אישור תקנון</dt><dd>{stamp(b.terms_accepted_at)}{b.terms_version ? ` · ${b.terms_version}` : ""}</dd></div>}
          </dl>
          {b.notes && <p className="rounded-lg bg-muted p-3 whitespace-pre-line">{b.notes}</p>}
          <table className="w-full text-sm">
            <thead><tr className="text-xs text-muted-foreground text-right"><th className="font-medium py-1">שורה</th><th className="font-medium">כמות</th><th className="font-medium">קוד הכנסה</th><th className="font-medium">לפני מע״מ</th><th className="font-medium">כולל מע״מ</th></tr></thead>
            <tbody>
              {(b.lines || []).map((l, i) => (
                <tr key={i} className="border-t border-border"><td className="py-1.5">{l.name}</td><td>{l.quantity}</td><td>{l.income_code}</td><td className="tabular-nums">{shekel(l.net)}</td><td className="tabular-nums">{shekel(l.gross)}</td></tr>
              ))}
            </tbody>
          </table>
          {b.history?.length > 0 && (
            <ul className="space-y-1 text-xs text-muted-foreground">
              {b.history.map((h, i) => <li key={i}>{stamp(h.at)} · {h.by} · {h.action}</li>)}
            </ul>
          )}
          <div className="flex flex-wrap items-end gap-2 pt-1">
            {b.status === "paid_pending_approval" && <Button className="h-11" disabled={busy} onClick={() => run("approve", {}, "ההזמנה אושרה")}>אישור ההזמנה</Button>}
            {["quote_requested", "quote_sent"].includes(b.status) && (
              <>
                <label className="space-y-1 text-xs font-medium">מחיר החלל לפני מע״מ
                  <input type="number" min={1} step="0.01" className={cn(FIELD, "w-40")} value={price} onChange={(e) => setPrice(e.target.value)} />
                </label>
                <Button className="h-11" disabled={busy || !(Number(price) > 0)} onClick={() => run("send_quote", { price: Number(price) }, "הצעת המחיר נשלחה ללקוח")}>{b.status === "quote_sent" ? "שליחת הצעה מעודכנת" : "שליחת הצעת מחיר"}</Button>
              </>
            )}
            {b.status === "cancelled_refund_pending" && <Button className="h-11" disabled={busy} onClick={() => run("mark_refunded", {}, "ההחזר סומן כבוצע")}>ההחזר בוצע</Button>}
            {canReject && (
              <>
                <input aria-label="סיבת הדחייה" placeholder="סיבת הדחייה (לא חובה)" maxLength={300} className={cn(FIELD, "w-56")} value={reason} onChange={(e) => setReason(e.target.value)} />
                <Button variant="outline" className="h-11" disabled={busy} onClick={() => run("reject", { reason }, "ההזמנה נדחתה")}>דחייה</Button>
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}