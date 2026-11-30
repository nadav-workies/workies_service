import { FIELD } from "@/lib/roomBooking";
import { INCOME_CODES } from "@/lib/guestBooking";

// The part of the space form that controls the public guest booking page.
export default function GuestSpaceFields({ f, set }) {
  const input = (id, label, props) => (
    <div className="space-y-1.5"><label htmlFor={`sp-${id}`} className="text-sm font-medium">{label}</label><input id={`sp-${id}`} className={FIELD} value={f[id] ?? ""} onChange={set(id)} {...props} /></div>
  );
  const check = (id, label) => (
    <label className="flex items-center gap-2 text-sm min-h-11"><input type="checkbox" checked={!!f[id]} onChange={set(id)} className="w-5 h-5" />{label}</label>
  );
  return (
    <fieldset className="space-y-3 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold">הזמנת אורחים וחיוב</legend>
      <div className="grid sm:grid-cols-2 gap-x-3">
        {check("guest_bookable", "מוצג בדף ההזמנה לאורחים")}
        {check("requires_quote", "דורש הצעת מחיר")}
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="sp-income_code" className="text-sm font-medium">קוד חשבון הכנסה</label>
          <select id="sp-income_code" required={!!f.guest_bookable} className={FIELD} value={f.income_code || ""} onChange={set("income_code")}>
            <option value="">בחירה…</option>
            {INCOME_CODES.map(([code, name]) => <option key={code} value={code}>{code} · {name}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sp-pricing_model" className="text-sm font-medium">אופן התמחור</label>
          <select id="sp-pricing_model" className={FIELD} value={f.pricing_model || "hourly"} onChange={set("pricing_model")}>
            <option value="hourly">לשעה</option><option value="daily">ליום</option><option value="package">חבילה</option>
          </select>
        </div>
        {input("guest_price", "מחיר לאורח לפני מע״מ", { type: "number", min: 0, step: "0.01", required: !!f.guest_bookable && !f.requires_quote })}
        {input("min_minutes", "מינימום זמן (דקות)", { type: "number", min: 30, step: 30 })}
        {input("buffer_before_min", "מרווח לפני (דקות)", { type: "number", min: 0 })}
        {input("buffer_after_min", "מרווח אחרי (דקות)", { type: "number", min: 0 })}
      </div>
    </fieldset>
  );
}