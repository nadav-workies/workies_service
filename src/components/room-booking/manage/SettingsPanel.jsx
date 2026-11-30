import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD } from "@/lib/roomBooking";
import { CARD } from "@/lib/bookingAdmin";
import Field from "@/components/room-booking/manage/Field";

export default function SettingsPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["room-admin-rules"], queryFn: async () => (await base44.entities.BookingRules.filter({ key: "default" }, { limit: 1 })).items[0] || null });
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { setEmail(data?.notify_email || ""); }, [data]);
  if (isLoading) return <p className="text-sm text-muted-foreground py-6">טוען…</p>;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const notify_email = email.trim().toLowerCase();
    if (data) await base44.entities.BookingRules.update(data.id, { notify_email });
    else await base44.entities.BookingRules.create({ key: "default", notify_email });
    await qc.invalidateQueries({ queryKey: ["room-admin-rules"] });
    setSaving(false);
    toast({ title: "ההגדרות נשמרו" });
  };

  return (
    <form onSubmit={save} className={cn(CARD, "p-5 space-y-4 max-w-2xl")}>
      <h2 className="text-lg font-bold">התראות מנהל</h2>
      <Field label="מייל להתראות" htmlFor="st-email">
        <input id="st-email" type="email" dir="ltr" maxLength={150} className={FIELD} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <p className="text-sm text-muted-foreground">לכתובת הזו נשלחת הודעה כשהזמנה חדשה ממתינה לאישור הצוות. הכתובת צריכה להיות של משתמש/ת רשום/ה במערכת. שדה ריק מכבה את ההתראה.</p>
      <div className="flex justify-end"><Button type="submit" className="h-11" disabled={saving || email.trim().toLowerCase() === (data?.notify_email || "")}>שמירה</Button></div>
    </form>
  );
}