import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { FIELD, GROUPS, WEEKDAYS, CUTOFF_UNITS, fromMin } from "@/lib/roomBooking";

const HOURS = Array.from({ length: 19 }, (_, i) => fromMin((i + 5) * 60));
const KEYS = ["edit_cutoff_value", "edit_cutoff_unit", "hours_from", "hours_to", "max_consecutive_hours", "max_advance_days", "min_lead_minutes", "slot_minutes", "recurrence_enabled", "recurrence_max_months", "closed_weekdays", "default_groups", "default_monthly_credits", "customer_note"];
const NUMERIC = ["edit_cutoff_value", "max_consecutive_hours", "max_advance_days", "min_lead_minutes", "slot_minutes", "recurrence_max_months", "default_monthly_credits"];

const Card = ({ title, children }) => <section className="rounded-2xl bg-card border border-border p-4 space-y-1"><h2 className="font-bold pb-2">{title}</h2>{children}</section>;
const Line = ({ label, children }) => <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-t border-border text-sm"><span>{label}</span><div className="flex items-center gap-2">{children}</div></div>;

export default function ManageRules() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["room-admin-rules"], queryFn: async () => (await base44.entities.BookingRules.filter({ key: "default" }, { limit: 1 })).items[0] });
  const [f, setF] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setF(Object.fromEntries(KEYS.map((k) => [k, data[k]]))); }, [data]);
  if (!f) return <p className="text-sm text-muted-foreground py-6">טוען…</p>;

  const dirty = KEYS.some((k) => JSON.stringify(f[k]) !== JSON.stringify(data[k]));
  const set = (k, v) => setF({ ...f, [k]: v });
  const number = (k, props) => <input type="number" min={0} aria-label={k} className={`${FIELD} w-24`} value={f[k] ?? ""} onChange={(e) => set(k, e.target.value)} {...props} />;
  const pick = (k, options) => <select aria-label={k} className={`${FIELD} w-auto`} value={f[k]} onChange={(e) => set(k, e.target.value)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  const toggleIn = (k, v) => set(k, (f[k] || []).includes(v) ? f[k].filter((x) => x !== v) : [...(f[k] || []), v]);
  const checks = (k, options) => (
    <div className="flex flex-wrap gap-x-4">{options.map(([v, l]) => (
      <label key={v} className="flex items-center gap-2 min-h-11"><input type="checkbox" className="w-5 h-5" checked={(f[k] || []).includes(v)} onChange={() => toggleIn(k, v)} />{l}</label>
    ))}</div>
  );

  const save = async () => {
    setSaving(true);
    const patch = { ...f };
    for (const k of NUMERIC) patch[k] = Number(f[k]) || 0;
    await base44.entities.BookingRules.update(data.id, patch);
    await qc.invalidateQueries({ queryKey: ["room-admin-rules"] });
    qc.invalidateQueries({ queryKey: ["room-calendar"] });
    setSaving(false);
    toast({ title: "הכללים נשמרו ונכנסו לתוקף" });
  };

  return (
    <div className="space-y-4 pb-24">
      <p className="text-sm text-muted-foreground">מה לקוח מזוהה רואה ביומן החדרים ומה מותר לו לעשות לבד. הערכים כאן הם ברירות מחדל שאפשר לשנות בכל רגע, והצוות אינו מוגבל בהם.</p>
      <Card title="שינוי וביטול">
        <Line label="לקוח יכול לשנות או לבטל הזמנה עד">{number("edit_cutoff_value")}{pick("edit_cutoff_unit", Object.entries(CUTOFF_UNITS))}<span>לפני תחילת הפגישה</span></Line>
        <div className="pt-2.5 border-t border-border space-y-1.5">
          <label htmlFor="rb-note" className="text-sm">הערת מדיניות שמוצגת ללקוח בחלון ההזמנה (לא חובה)</label>
          <textarea id="rb-note" rows={2} maxLength={600} className={`${FIELD} h-auto py-2`} value={f.customer_note || ""} onChange={(e) => set("customer_note", e.target.value)} />
        </div>
      </Card>
      <Card title="מתי ולכמה זמן אפשר להזמין">
        <Line label="שעות הזמנה">{pick("hours_from", HOURS.map((h) => [h, h]))}<span>עד</span>{pick("hours_to", HOURS.map((h) => [h, h]))}</Line>
        <Line label="משך מקסימלי ברצף">{number("max_consecutive_hours", { min: 1 })}<span>שעות</span></Line>
        <Line label="כמה זמן מראש אפשר להזמין">{number("max_advance_days", { min: 1 })}<span>ימים קדימה</span></Line>
        <Line label="הזמנה של הרגע האחרון, לפחות">{number("min_lead_minutes")}<span>דקות לפני</span></Line>
        <Line label="מרווח בבחירת שעות">{pick("slot_minutes", [[15, "15 דקות"], [30, "30 דקות"], [60, "60 דקות"]])}</Line>
        <Line label="הזמנה חוזרת שבועית">
          <label className="flex items-center gap-2 min-h-11"><input type="checkbox" className="w-5 h-5" checked={!!f.recurrence_enabled} onChange={(e) => set("recurrence_enabled", e.target.checked)} />פעילה, עד</label>
          {number("recurrence_max_months", { min: 1 })}<span>חודשים קדימה</span>
        </Line>
        <Line label="ימים סגורים להזמנה עצמית">{checks("closed_weekdays", WEEKDAYS.map((d, i) => [i, d]))}</Line>
      </Card>
      <Card title="תצוגה וקרדיטים">
        <Line label="קבוצות חללים שמוצגות בכניסה">{checks("default_groups", GROUPS.map((g) => [g.key, g.label]))}</Line>
        <Line label="הקצאה חודשית ללקוח שזוהה אוטומטית">{number("default_monthly_credits", { step: 0.5 })}<span>קרדיטים</span></Line>
      </Card>
      <div className="fixed bottom-0 inset-x-0 lg:right-60 z-20 bg-card border-t border-border px-4 py-3 flex items-center justify-end gap-3">
        <span className="text-sm text-muted-foreground" aria-live="polite">{dirty ? "יש שינויים שלא נשמרו" : "כל השינויים שמורים"}</span>
        <Button variant="outline" className="h-11" disabled={!dirty || saving} onClick={() => setF(Object.fromEntries(KEYS.map((k) => [k, data[k]])))}>ביטול שינויים</Button>
        <Button className="h-11" disabled={!dirty || saving} onClick={save}>שמירה</Button>
      </div>
    </div>
  );
}