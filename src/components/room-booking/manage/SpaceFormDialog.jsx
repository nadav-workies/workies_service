import { useState } from "react";
import { X, Star, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FIELD, GROUPS } from "@/lib/roomBooking";
import { INCOME_CODES } from "@/lib/guestBooking";
import GuestSpaceFields from "@/components/room-booking/manage/GuestSpaceFields";

const MODES = [["instant", "הזמנה מיידית"], ["approval", "באישור הצוות"], ["quote_only", "בתיאום עם הצוות בלבד"]];
const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

export default function SpaceFormDialog({ space, spaces, onClose, onSaved }) {
  const [f, setF] = useState({
    name: "", group: "meeting", capacity: "", booking_unit: "hour", booking_mode: "instant", credits_eligible: true, credit_rate: 1, price: "",
    description: "", color: "#9C8CE8", sort_order: spaces.length + 1, tenant_self_booking: true, tenant_default_visible: true, is_active: true,
    ...space, amenities: (space?.amenities || []).join(", "), images: space?.images || [], linked_space_ids: space?.linked_space_ids || [],
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const input = (id, label, props) => (
    <div className="space-y-1.5"><label htmlFor={`sp-${id}`} className="text-sm font-medium">{label}</label><input id={`sp-${id}`} className={FIELD} value={f[id] ?? ""} onChange={set(id)} {...props} /></div>
  );
  const select = (id, label, options) => (
    <div className="space-y-1.5"><label htmlFor={`sp-${id}`} className="text-sm font-medium">{label}</label>
      <select id={`sp-${id}`} className={FIELD} value={f[id]} onChange={set(id)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </div>
  );
  const check = (id, label) => (
    <label className="flex items-center gap-2 text-sm min-h-11"><input type="checkbox" checked={!!f[id]} onChange={set(id)} className="w-5 h-5" />{label}</label>
  );

  const upload = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    setBusy(true);
    const urls = [];
    for (const file of files) urls.push((await base44.integrations.Core.UploadPublicFile({ file })).file_url);
    setF((p) => ({ ...p, images: [...p.images, ...urls] }));
    setBusy(false);
  };
  const toggleLink = (id) => setF({ ...f, linked_space_ids: f.linked_space_ids.includes(id) ? f.linked_space_ids.filter((x) => x !== id) : [...f.linked_space_ids, id] });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const data = {
      name: f.name.trim(), group: f.group, capacity: num(f.capacity), booking_unit: f.booking_unit, booking_mode: f.booking_mode,
      credits_eligible: f.credits_eligible, credit_rate: Number(f.credit_rate) || 0, price: num(f.price), description: f.description, color: f.color,
      amenities: f.amenities.split(",").map((a) => a.trim()).filter(Boolean), images: f.images, linked_space_ids: f.linked_space_ids,
      sort_order: Number(f.sort_order) || 0, tenant_self_booking: f.tenant_self_booking, tenant_default_visible: f.tenant_default_visible, is_active: f.is_active,
      guest_bookable: !!f.guest_bookable, requires_quote: !!f.requires_quote, income_code: f.income_code || "",
      income_account_name: INCOME_CODES.find(([c]) => c === f.income_code)?.[1] || "", pricing_model: f.pricing_model || "hourly", guest_price: num(f.guest_price),
      min_minutes: Number(f.min_minutes) || 60, buffer_before_min: Number(f.buffer_before_min) || 0, buffer_after_min: Number(f.buffer_after_min) || 0,
    };
    if (space) await base44.entities.BookingSpace.update(space.id, data);
    else await base44.entities.BookingSpace.create(data);
    onSaved();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-2xl max-h-[92dvh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-start">
          <DialogTitle>{space ? `עריכת ${space.name}` : "חלל חדש"}</DialogTitle>
          <DialogDescription>השינויים נכנסים לתוקף מיד ביומן החדרים.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            {input("name", "שם החלל", { required: true, maxLength: 80 })}
            {select("group", "קבוצה", GROUPS.map((g) => [g.key, g.label]))}
            {input("capacity", "קיבולת משתתפים", { type: "number", min: 1 })}
            {select("booking_unit", "יחידת הזמנה", [["hour", "לפי שעה"], ["day", "יום שלם"]])}
            {select("booking_mode", "אופן הזמנה", MODES)}
            {input("price", "מחיר ליחידה לפני מע״מ (לא חובה)", { type: "number", min: 0 })}
            {input("credit_rate", f.booking_unit === "day" ? "קרדיטים ליום" : "קרדיטים לשעה", { type: "number", min: 0, step: 0.5 })}
            {input("sort_order", "סדר תצוגה", { type: "number" })}
          </div>
          <div className="grid sm:grid-cols-2 gap-x-3">
            {check("credits_eligible", "אפשר להזמין בקרדיטים")}
            {check("tenant_self_booking", "פתוח להזמנה עצמית של לקוחות")}
            {check("tenant_default_visible", "מוצג ללקוחות ביומן (כבוי = מוסתר מלקוחות)")}
            {check("is_active", "חלל פעיל")}
          </div>
          <GuestSpaceFields f={f} set={set} />
          <div className="space-y-1.5">
            <label htmlFor="sp-description" className="text-sm font-medium">תיאור</label>
            <textarea id="sp-description" rows={2} maxLength={600} className={`${FIELD} h-auto py-2`} value={f.description || ""} onChange={set("description")} />
          </div>
          {input("amenities", "מה כלול (מופרד בפסיקים)", { placeholder: "מסך, לוח מחיק, מצלמת וידאו" })}
          <div className="flex items-center gap-3">
            <label htmlFor="sp-color" className="text-sm font-medium">צבע ביומן</label>
            <input id="sp-color" type="color" value={f.color || "#9C8CE8"} onChange={set("color")} className="h-11 w-16 rounded-lg border border-input bg-card" />
          </div>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">חללים מקושרים (נחסמים יחד)</legend>
            <div className="flex flex-wrap gap-x-4">
              {spaces.filter((s) => s.id !== space?.id).map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-sm min-h-11"><input type="checkbox" className="w-5 h-5" checked={f.linked_space_ids.includes(s.id)} onChange={() => toggleLink(s.id)} />{s.name}</label>
              ))}
            </div>
          </fieldset>
          <div className="space-y-2">
            <p className="text-sm font-medium">תמונות (הראשונה היא הראשית)</p>
            <div className="flex flex-wrap gap-2">
              {f.images.map((url, i) => (
                <div key={url} className="relative w-28 h-20 rounded-lg overflow-hidden bg-muted">
                  <img src={url} alt={`תמונה ${i + 1}`} className="w-full h-full object-cover" />
                  <button type="button" aria-label="הסרת התמונה" className="absolute top-1 left-1 rounded-full bg-secondary text-secondary-foreground p-1.5" onClick={() => setF({ ...f, images: f.images.filter((u) => u !== url) })}><X className="w-3.5 h-3.5" /></button>
                  {i > 0 && <button type="button" aria-label="הפיכה לתמונה ראשית" className="absolute top-1 right-1 rounded-full bg-secondary text-secondary-foreground p-1.5" onClick={() => setF({ ...f, images: [url, ...f.images.filter((u) => u !== url)] })}><Star className="w-3.5 h-3.5" /></button>}
                </div>
              ))}
              <label className="w-28 h-20 rounded-lg border-2 border-dashed border-input flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground cursor-pointer">
                <Upload className="w-4 h-4" />{busy ? "מעלה…" : "העלאת תמונות"}
                <input type="file" accept="image/*" multiple className="sr-only" onChange={upload} disabled={busy} />
              </label>
            </div>
          </div>
          <Button type="submit" className="w-full h-12" disabled={busy}>{busy ? "שומר…" : "שמירה"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}