import { cn } from "@/lib/utils";
import { CARD, PACKAGES, TAG, shekel } from "@/lib/bookingAdmin";

const TH = "text-right font-medium text-muted-foreground px-4 py-3 whitespace-nowrap";
const TD = "px-4 py-4 whitespace-nowrap tabular-nums";
const PURCHASE = [
  "נוצר חשבון לקוח (או מתעדכן חשבון קיים), והשעות נטענות אליו.",
  "תוקף השעות: שנה מיום הרכישה. שעות שלא נוצלו פגות.",
  "השעות מנוצלות בחדרי ישיבות לפי קרדיט אחד לשעה.",
  "הלקוח מאשר בעת הרכישה את ״תנאי רכישת חבילת שעות״.",
];

export default function PackagesPanel() {
  return (
    <div className="space-y-4">
      <div className={cn(CARD, "overflow-x-auto")}>
        <table className="w-full text-sm">
          <thead className="border-b border-border">
            <tr><th className={TH}>חבילה</th><th className={TH}>מחיר (לפני מע״מ)</th><th className={TH}>הנחה</th><th className={TH}>מחיר לשעה</th><th className={TH}>תוקף</th><th className={TH}>סטטוס</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {PACKAGES.map((p) => (
              <tr key={p.hours}>
                <td className={cn(TD, "font-bold")}>חבילת {p.hours} שעות · חדרי ישיבות</td>
                <td className={TD}>{shekel(p.price)}</td>
                <td className={TD}>{p.discount}%</td>
                <td className={TD}>{shekel(p.price / p.hours)}</td>
                <td className={TD}>12 חודשים מהרכישה</td>
                <td className={TD}><span className={cn(TAG, "bg-emerald-100 text-emerald-800")}>במחירון</span></td>
              </tr>
            ))}
            <tr className="text-muted-foreground">
              <td className={TD}>חבילות משרד יומי</td><td className={TD}>—</td><td className={TD}>—</td><td className={TD}>—</td><td className={TD}>—</td>
              <td className={TD}><span className={cn(TAG, "bg-muted text-muted-foreground")}>בהמשך</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <section className={cn(CARD, "p-5 space-y-3")}>
          <h2 className="font-bold">מה קורה ברכישה</h2>
          <ul className="space-y-2 text-sm list-disc pr-5">{PURCHASE.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
        <section className={cn(CARD, "p-5 space-y-3")}>
          <h2 className="font-bold">מקור המחירים</h2>
          <p className="text-sm">מחירון ראשי · חוזים. שינוי מחיר נעשה במחירון הראשי ומתעדכן כאן ובדף ההזמנה. חבילות משרד יומי יתווספו בהמשך.</p>
          <p className="text-sm text-muted-foreground">רכישה אונליין תיפתח עם חיבור הסליקה. עד אז הצוות טוען שעות ללקוח במסך ״לקוחות וקרדיטים״.</p>
        </section>
      </div>
    </div>
  );
}