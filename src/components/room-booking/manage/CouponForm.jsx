import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD, GROUPS } from "@/lib/roomBooking";
import { CARD } from "@/lib/bookingAdmin";
import Field from "@/components/room-booking/manage/Field";

const EMPTY = { code: "", discount_type: "percent", value: "", valid_from: "", valid_to: "", space_group: "" };

export default function CouponForm({ onSaved }) {
  const [f, setF] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k, v) => { setError(""); setF((p) => ({ ...p, [k]: v })); };

  const save = async (e) => {
    e.preventDefault();
    const code = f.code.trim().toUpperCase().replace(/\s+/g, "");
    const value = Number(f.value);
    if (!(value > 0) || (f.discount_type === "percent" && value > 100)) return setError(f.discount_type === "percent" ? "אחוז ההנחה צריך להיות בין 1 ל-100." : "סכום ההנחה צריך להיות גדול מאפס.");
    if (f.valid_from && f.valid_to && f.valid_to < f.valid_from) return setError("תאריך הסיום מוקדם מתאריך ההתחלה.");
    setSaving(true);
    try {
      const existing = await base44.entities.BookingCoupon.count({ code });
      if (existing) return setError(`הקוד ${code} כבר קיים. בחרו קוד אחר.`);
      await base44.entities.BookingCoupon.create({ ...f, code, value, is_active: true });
      setF(EMPTY);
      toast({ title: `הקופון ${code} נוצר` });
      onSaved();
    } catch (err) {
      setError(err.message || "השמירה נכשלה. נסו שוב.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className={cn(CARD, "p-5 space-y-4")}>
      <h2 className="text-lg font-bold">קופון חדש</h2>
      <Field label="קוד" htmlFor="cp-code"><input id="cp-code" required minLength={3} maxLength={30} dir="ltr" placeholder="WINTER10" className={cn(FIELD, "uppercase placeholder:normal-case")} value={f.code} onChange={(e) => set("code", e.target.value)} /></Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="סוג הנחה" htmlFor="cp-type">
          <select id="cp-type" className={FIELD} value={f.discount_type} onChange={(e) => set("discount_type", e.target.value)}>
            <option value="percent">אחוז</option>
            <option value="amount">סכום בשקלים</option>
          </select>
        </Field>
        <Field label="ערך" htmlFor="cp-value"><input id="cp-value" type="number" required min={0} step="0.01" placeholder="10" className={FIELD} value={f.value} onChange={(e) => set("value", e.target.value)} /></Field>
        <Field label="בתוקף מ" htmlFor="cp-from"><input id="cp-from" type="date" className={FIELD} value={f.valid_from} onChange={(e) => set("valid_from", e.target.value)} /></Field>
        <Field label="עד" htmlFor="cp-to"><input id="cp-to" type="date" className={FIELD} value={f.valid_to} onChange={(e) => set("valid_to", e.target.value)} /></Field>
      </div>
      <Field label="חללים" htmlFor="cp-group">
        <select id="cp-group" className={FIELD} value={f.space_group} onChange={(e) => set("space_group", e.target.value)}>
          <option value="">כל החללים</option>
          {GROUPS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
        </select>
      </Field>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="h-12 w-full text-base font-bold" disabled={saving}>יצירת הקופון</Button>
    </form>
  );
}