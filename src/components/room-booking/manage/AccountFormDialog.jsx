import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FIELD, normName } from "@/lib/roomBooking";

const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

export default function AccountFormDialog({ account, onClose, onSaved }) {
  const [f, setF] = useState({
    name: account?.name || "", room_number: account?.room_number || "", monthly_credits: account?.monthly_credits ?? 0,
    max_advance_days: account?.max_advance_days ?? "", max_consecutive_hours: account?.max_consecutive_hours ?? "", is_active: account?.is_active !== false,
  });
  const [saving, setSaving] = useState(false);
  const customers = useQuery({ queryKey: ["room-admin-customer-names"], queryFn: () => base44.entities.RoomTenant.list({ distinct: "customer_name" }) });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = {
      name: f.name.trim(), name_key: normName(f.name), room_number: f.room_number.trim(), monthly_credits: Number(f.monthly_credits) || 0,
      max_advance_days: num(f.max_advance_days), max_consecutive_hours: num(f.max_consecutive_hours), is_active: f.is_active,
    };
    if (account) await base44.entities.BookingAccount.update(account.id, data);
    else await base44.entities.BookingAccount.create(data);
    onSaved();
  };
  const field = (id, label, props) => (
    <div className="space-y-1.5"><label htmlFor={id} className="text-sm font-medium">{label}</label><input id={id} className={FIELD} value={f[id]} onChange={set(id)} {...props} /></div>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-md" dir="rtl">
        <DialogHeader className="text-start">
          <DialogTitle>{account ? "עריכת לקוח" : "הוספת לקוח"}</DialogTitle>
          <DialogDescription>ההקצאה החודשית מתחדשת בתחילת כל חודש. שם זהה לשם במאגר הלקוחות מאפשר זיהוי אוטומטי.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {field("name", "שם הלקוח / החברה", { required: true, maxLength: 150, list: "rb-customers" })}
          <datalist id="rb-customers">{(customers.data?.items || []).filter(Boolean).map((n) => <option key={n} value={n} />)}</datalist>
          <div className="grid grid-cols-2 gap-3">
            {field("room_number", "מספר משרד", { maxLength: 20 })}
            {field("monthly_credits", "קרדיטים בחודש", { type: "number", min: 0, step: 0.5, required: true })}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field("max_advance_days", "חריגה: ימים מראש", { type: "number", min: 1, placeholder: "לפי הכלל הכללי" })}
            {field("max_consecutive_hours", "חריגה: שעות ברצף", { type: "number", min: 1, placeholder: "לפי הכלל הכללי" })}
          </div>
          <label className="flex items-center gap-2 text-sm min-h-11">
            <input type="checkbox" checked={f.is_active} onChange={set("is_active")} className="w-5 h-5" />לקוח פעיל להזמנות
          </label>
          <Button type="submit" className="w-full h-12" disabled={saving}>{saving ? "שומר…" : "שמירה"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}