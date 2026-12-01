import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fullDate } from "@/lib/bookingAdmin";
import CreditsUsage from "@/components/room-booking/CreditsUsage";

// The customer's credit status: monthly allocation first, purchased packages as a reserve.
export default function CreditsCard({ account: a, onBuy }) {
  const pct = a.monthly ? Math.min(100, Math.round((a.used / a.monthly) * 100)) : 0;
  const next = a.packages[0];
  return (
    <section className="rounded-2xl bg-card border border-border p-4 space-y-3" aria-label="הקרדיטים שלי">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-bold">הקרדיטים שלי</h2>
          <p className="text-xs text-muted-foreground">זמינים להזמנה: <b className="text-foreground tabular-nums">{a.available}</b></p>
        </div>
        <Button className="h-10 gap-1 bg-blue-600 text-white hover:bg-blue-700" onClick={() => onBuy()}><Plus className="w-4 h-4" />רכישת קרדיטים</Button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-muted-foreground">חודשיים · מתחדשים כל חודש</p>
          <p className="text-xl font-bold tabular-nums mt-0.5">{a.balance} <span className="text-sm font-medium text-muted-foreground">מתוך {a.monthly}</span></p>
          <div className="h-1.5 rounded-full bg-border mt-2 overflow-hidden"><div className="h-full bg-blue-600" style={{ width: `${pct}%` }} /></div>
          <p className="text-xs text-muted-foreground mt-1">נוצלו החודש: {a.used}</p>
        </div>
        <div className="rounded-xl bg-muted p-3">
          <p className="text-xs text-muted-foreground">שנרכשו · רזרבה</p>
          <p className="text-xl font-bold tabular-nums mt-0.5">{a.prepaid}</p>
          <p className="text-xs text-muted-foreground mt-1">{next ? `בתוקף עד ${fullDate(next.expires_at)}` : "אין חבילה פעילה"}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">בכל הזמנה מנוצלים קודם הקרדיטים החודשיים, ורק אחריהם הקרדיטים שנרכשו.</p>
      {a.pending.map((p) => (
        <p key={p.number} className="text-sm rounded-xl bg-blue-50 text-blue-900 p-3">
          חבילת {p.hours} קרדיטים ממתינה לתשלום. {p.payment_url && <a href={p.payment_url} className="font-semibold underline">להשלמת התשלום</a>}
        </p>
      ))}
      <CreditsUsage usage={a.usage} />
    </section>
  );
}