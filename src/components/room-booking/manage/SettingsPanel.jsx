import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD } from "@/lib/roomBooking";
import { CARD } from "@/lib/bookingAdmin";
import Field from "@/components/room-booking/manage/Field";

const EMPTY = { notify_email: "", guest_hold_minutes: 15, guest_contact: "", sumit_income_field: "none" };

export default function SettingsPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["room-admin-rules"], queryFn: async () => (await base44.entities.BookingRules.filter({ key: "default" }, { limit: 1 })).items[0] || null });
  const [f, setF] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setF({ notify_email: data?.notify_email || "", guest_hold_minutes: data?.guest_hold_minutes ?? 15, guest_contact: data?.guest_contact || "", sumit_income_field: data?.sumit_income_field || "none" });
  }, [data]);
  if (isLoading) return <p className="text-sm text-muted-foreground py-6">טוען…</p>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const values = { ...f, notify_email: f.notify_email.trim().toLowerCase(), guest_contact: f.guest_contact.trim(), guest_hold_minutes: Math.max(5, Number(f.guest_hold_minutes) || 15) };
    if (data) await base44.entities.BookingRules.update(data.id, values);
    else await base44.entities.BookingRules.create({ key: "default", ...values });
    await qc.invalidateQueries({ queryKey: ["room-admin-rules"] });
    setSaving(false);
    toast({ title: "ההגדרות נשמרו" });
  };

  return (
    <form onSubmit={save} className="space-y-4 max-w-2xl">
      <section className={cn(CARD, "p-5 space-y-4")}>
        <h2 className="text-lg font-bold">התראות מנהל</h2>
        <Field label="מייל להתראות" htmlFor="st-email">
          <input id="st-email" type="email" dir="ltr" maxLength={150} className={FIELD} value={f.notify_email} onChange={set("notify_email")} />
        </Field>
        <p className="text-sm text-muted-foreground">לכתובת הזו נשלחת הודעה על הזמנה שממתינה לאישור, על בקשה להצעת מחיר ועל ביטול שממתין להחזר. הכתובת צריכה להיות של משתמש/ת רשום/ה במערכת. שדה ריק מכבה את ההתראה.</p>
      </section>
      <section className={cn(CARD, "p-5 space-y-4")}>
        <h2 className="text-lg font-bold">הזמנות אורחים</h2>
        <Field label="כמה דקות החלל נשמר עד התשלום" htmlFor="st-hold">
          <input id="st-hold" type="number" min={5} max={120} className={FIELD} value={f.guest_hold_minutes} onChange={set("guest_hold_minutes")} />
        </Field>
        <Field label="פרטי קשר שמוצגים ללקוח כשאי אפשר לבטל או להזיז" htmlFor="st-contact">
          <input id="st-contact" maxLength={200} className={FIELD} value={f.guest_contact} onChange={set("guest_contact")} />
        </Field>
        <Field label="באיזה שדה נשלח קוד ההכנסה בשורת החיוב ב-Sumit" htmlFor="st-income">
          <select id="st-income" className={FIELD} value={f.sumit_income_field} onChange={set("sumit_income_field")}>
            <option value="none">לא נשלח (נשמר רק בהזמנה)</option>
            <option value="sku">מק״ט הפריט (SKU)</option>
            <option value="external_identifier">מזהה חיצוני של הפריט</option>
          </select>
        </Field>
        <p className="text-sm text-muted-foreground">יש לבחור את השדה שבו ה-AIO שולח היום את קוד ההכנסה במסך ״קישור לחיוב״. עד שזה נבדק, הקוד נשמר בכל שורה בהזמנה ואינו נשלח ל-Sumit.</p>
      </section>
      <div className="flex justify-end"><Button type="submit" className="h-11" disabled={saving}>שמירה</Button></div>
    </form>
  );
}