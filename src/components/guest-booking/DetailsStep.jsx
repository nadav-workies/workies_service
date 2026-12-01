import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GUEST_FIELD } from "@/lib/guestBooking";

// The details start from the signed-in account. The email is the account's and can't be changed here.
export default function DetailsStep({ terms = [], quoteOnly, busy, error, coupon, onCoupon, couponInvalid, onSubmit, initial = {} }) {
  const [f, setF] = useState({ name: initial.name || "", email: initial.email || "", phone: initial.phone || "", id_number: initial.id_number || "", notes: "", agreed: false });
  const [code, setCode] = useState(coupon || "");
  const [open, setOpen] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const field = (id, label, props) => (
    <label className="block space-y-1.5 text-sm font-medium">{label}
      <input required className={GUEST_FIELD} value={f[id]} onChange={set(id)} {...props} />
    </label>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit({ customer: { name: f.name, email: f.email, phone: f.phone, id_number: f.id_number }, notes: f.notes }); }}
      className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("name", "שם מלא או שם העסק", { maxLength: 120, autoComplete: "name" })}
        {field("id_number", "ת.ז. או ח.פ. (לחשבונית)", { inputMode: "numeric", pattern: "[0-9]{8,9}", maxLength: 9, dir: "ltr" })}
        {field("email", "מייל", { type: "email", maxLength: 150, dir: "ltr", autoComplete: "email", readOnly: !!initial.email })}
        {field("phone", "טלפון", { type: "tel", maxLength: 20, dir: "ltr", autoComplete: "tel" })}
      </div>
      <label className="block space-y-1.5 text-sm font-medium">{quoteOnly ? "אילו שעות מתאימות ומה צריך באירוע?" : "הערות (לא חובה)"}
        <textarea rows={3} required={quoteOnly} maxLength={1000} className={`${GUEST_FIELD} h-auto py-3`} value={f.notes} onChange={set("notes")} />
      </label>
      {!quoteOnly && (
        <div className="flex items-end gap-2">
          <label className="flex-1 space-y-1.5 text-sm font-medium">קוד קופון (לא חובה)
            <input className={GUEST_FIELD} dir="ltr" maxLength={30} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          </label>
          <Button type="button" variant="outline" className="h-12 rounded-xl" onClick={() => onCoupon(code.trim())}>החלה</Button>
        </div>
      )}
      {couponInvalid && <p className="text-sm text-destructive">הקופון אינו תקף להזמנה הזו.</p>}
      <div className="space-y-2">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" required checked={f.agreed} onChange={(e) => setF({ ...f, agreed: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0" />
          <span>קראתי ואני מאשר/ת את התקנון ואת מדיניות הביטול.</span>
        </label>
        {terms.map((t) => (
          <div key={t.type} className="text-sm">
            <button type="button" className="font-medium underline underline-offset-4" onClick={() => setOpen(open === t.type ? null : t.type)}>{t.title || (t.type === "terms" ? "תקנון" : "מדיניות ביטול")}</button>
            {open === t.type && <p className="mt-2 max-h-60 overflow-y-auto whitespace-pre-line rounded-xl bg-muted p-4 text-muted-foreground">{t.highlights ? `${t.highlights}\n\n` : ""}{t.body}</p>}
          </div>
        ))}
      </div>
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl text-base font-semibold">
        {busy ? <Loader2 className="animate-spin" /> : !quoteOnly && <Lock />}{quoteOnly ? "שליחת בקשה להצעת מחיר" : "המשך לתשלום מאובטח"}
      </Button>
      {!quoteOnly && <p className="text-center text-xs text-muted-foreground">התשלום מתבצע בדף מאובטח של Sumit. החלל נשמר עבורך עד לסיום התשלום.</p>}
    </form>
  );
}