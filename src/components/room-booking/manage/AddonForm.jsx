import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD } from "@/lib/roomBooking";
import { ADDON_PRICING, CARD } from "@/lib/bookingAdmin";
import Field from "@/components/room-booking/manage/Field";
import { INCOME_CODES } from "@/lib/guestBooking";

export default function AddonForm({ addon, spaces, count, onClose, onSaved }) {
  const [f, setF] = useState({ name: addon?.name || "", pricing: addon?.pricing || "fixed", price: addon?.price ?? "", menu_url: addon?.menu_url || "", income_code: addon?.income_code || "", space_ids: addon?.space_ids || [], is_active: !!addon?.is_active });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const priced = ["fixed", "per_person", "quantity"].includes(f.pricing);
  const linked = f.space_ids.filter((id) => spaces.some((s) => s.id === id));
  const toggle = (id) => set("space_ids", linked.includes(id) ? linked.filter((x) => x !== id) : [...linked, id]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = { name: f.name.trim(), pricing: f.pricing, price: priced ? Number(f.price) || 0 : 0, menu_url: f.menu_url.trim(), income_code: f.income_code, space_ids: linked, is_active: f.is_active && linked.length > 0 };
    if (addon) await base44.entities.BookingAddon.update(addon.id, data);
    else await base44.entities.BookingAddon.create({ ...data, sort_order: count + 1 });
    setSaving(false);
    toast({ title: "התוספת נשמרה" });
    onSaved();
  };

  return (
    <form onSubmit={save} className={cn(CARD, "p-5 space-y-4")}>
      <h2 className="text-lg font-bold">{addon ? `עריכת תוספת · ${addon.name}` : "תוספת חדשה"}</h2>
      <Field label="שם התוספת" htmlFor="ad-name"><input id="ad-name" required maxLength={80} className={FIELD} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="תמחור" htmlFor="ad-pricing">
          <select id="ad-pricing" className={FIELD} value={f.pricing} onChange={(e) => set("pricing", e.target.value)}>
            {Object.entries(ADDON_PRICING).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="מחיר לפני מע״מ (₪)" htmlFor="ad-price">
          <input id="ad-price" type="number" min={0} step="0.01" disabled={!priced} required={priced} className={cn(FIELD, "disabled:opacity-50")} value={priced ? f.price : ""} onChange={(e) => set("price", e.target.value)} />
        </Field>
      </div>
      <Field label="קוד חשבון הכנסה" htmlFor="ad-income">
        <select id="ad-income" required className={FIELD} value={f.income_code} onChange={(e) => set("income_code", e.target.value)}>
          <option value="">בחירה…</option>
          {INCOME_CODES.map(([code, name]) => <option key={code} value={code}>{code} · {name}</option>)}
        </select>
      </Field>
      {f.pricing === "quote" && <p className="text-sm text-muted-foreground">הלקוח מסמן את התוספת בלי לראות מחיר, והצוות חוזר אליו עם הצעה.</p>}
      <Field label="קישור לתפריט או לקטלוג הספק (לא חובה)" htmlFor="ad-menu"><input id="ad-menu" type="url" maxLength={500} dir="ltr" className={FIELD} value={f.menu_url} onChange={(e) => set("menu_url", e.target.value)} /></Field>
      <fieldset className="space-y-1">
        <legend className="text-sm font-medium">שייכת למוצרים</legend>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-4">
          {spaces.map((s) => <label key={s.id} className="flex items-center gap-2 min-h-11 text-sm"><input type="checkbox" className="w-5 h-5" checked={linked.includes(s.id)} onChange={() => toggle(s.id)} />{s.name}</label>)}
        </div>
      </fieldset>
      <label className={cn("flex items-center gap-2 min-h-11 text-sm", !linked.length && "text-muted-foreground")}>
        <input type="checkbox" className="w-5 h-5" disabled={!linked.length} checked={f.is_active && linked.length > 0} onChange={(e) => set("is_active", e.target.checked)} />
        {linked.length ? "התוספת פעילה" : "אי אפשר להפעיל תוספת שלא משויכת למוצר"}
      </label>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="ghost" className="h-11" onClick={onClose}>סגירה</Button>
        <Button type="submit" className="h-11" disabled={saving}>שמירת התוספת</Button>
      </div>
    </form>
  );
}