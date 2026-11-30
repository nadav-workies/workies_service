import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw, ExternalLink } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { CARD, shekel } from "@/lib/bookingAdmin";
import { GUEST_STATUS, guestAdminApi } from "@/lib/guestBooking";
import GuestBookingRow from "@/components/room-booking/manage/GuestBookingRow";

const G = base44.entities.GuestBooking;
const TILES = [
  ["paid_pending_approval", "ממתינות לאישור"], ["quote_requested", "בקשות להצעת מחיר"],
  ["cancelled_refund_pending", "ממתינות להחזר"], ["awaiting_payment", "ממתינות לתשלום"],
];
const PAGE = 30;

export default function GuestBookingsPanel() {
  const qc = useQueryClient();
  const [status, setStatus] = useState("paid_pending_approval");
  const [limit, setLimit] = useState(PAGE);
  const [syncing, setSyncing] = useState(false);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

  const stats = useQuery({
    queryKey: ["guest-admin", "stats"],
    queryFn: async () => {
      const [byStatus, todayCount, income, pay] = await Promise.all([
        G.aggregate({ groupBy: "status" }),
        G.count({ date: today, status: { $in: ["confirmed", "paid_pending_approval"] } }),
        G.aggregate({ query: { paid_at: { $gte: `${today.slice(0, 7)}-01` }, status: { $in: ["confirmed", "paid_pending_approval"] } }, sum: ["total_net"] }),
        guestAdminApi("payment_status"),
      ]);
      return { counts: Object.fromEntries(byStatus.rows.map((r) => [r.status, r.count])), today: todayCount, income: income.rows[0]?.sum_total_net || 0, configured: pay.configured };
    },
  });
  const list = useQuery({
    queryKey: ["guest-admin", "list", status, limit],
    queryFn: () => G.filter(status === "all" ? {} : { status }, { sort: "-created_date", limit }),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["guest-admin"] });
  const sync = async () => {
    setSyncing(true);
    try {
      const r = await guestAdminApi("sync");
      toast({ title: r.configured ? `נבדקו ${r.checked} הזמנות: ${r.paid} שולמו, ${r.expired} פגו` : "החיבור ל-Sumit עדיין לא הוגדר", description: r.error || undefined });
      refresh();
    } catch (e) { toast({ title: e.message, variant: "destructive" }); }
    setSyncing(false);
  };
  const c = stats.data?.counts || {};
  const pick = (s) => { setStatus(s); setLimit(PAGE); };

  return (
    <div className="space-y-5">
      {stats.data && !stats.data.configured && (
        <p className={cn(CARD, "p-4 text-sm border-amber-300 bg-amber-50 text-amber-900")}>החיבור ל-Sumit עדיין לא הוגדר, ולכן לקוחות לא יכולים לשלם בדף ההזמנה. יש להוסיף את מפתחות Sumit בעמוד הסודות של האפליקציה.</p>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {TILES.map(([key, label]) => (
          <button key={key} type="button" onClick={() => pick(key)} className={cn(CARD, "p-4 text-right transition hover:shadow-sm", status === key && "border-foreground")}>
            <p className="text-2xl font-bold tabular-nums">{c[key] || 0}</p><p className="text-xs text-muted-foreground mt-1">{label}</p>
          </button>
        ))}
        <button type="button" onClick={() => pick("confirmed")} className={cn(CARD, "p-4 text-right transition hover:shadow-sm", status === "confirmed" && "border-foreground")}>
          <p className="text-2xl font-bold tabular-nums">{stats.data?.today ?? 0}</p><p className="text-xs text-muted-foreground mt-1">הזמנות היום</p>
        </button>
        <button type="button" onClick={() => pick("confirmed")} className={cn(CARD, "p-4 text-right transition hover:shadow-sm")}>
          <p className="text-2xl font-bold tabular-nums">{shekel(stats.data?.income)}</p><p className="text-xs text-muted-foreground mt-1">הכנסה החודש, לפני מע״מ</p>
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="סינון לפי סטטוס" value={status} onChange={(e) => pick(e.target.value)} className="h-11 rounded-lg border border-input bg-card px-3 text-sm">
          <option value="all">כל הסטטוסים</option>
          {Object.entries(GUEST_STATUS).map(([k, s]) => <option key={k} value={k}>{s.label} ({c[k] || 0})</option>)}
        </select>
        <Button variant="outline" className="h-11" onClick={sync} disabled={syncing}><RefreshCw className={cn(syncing && "animate-spin")} />בדיקת תשלומים עכשיו</Button>
        <Button asChild variant="ghost" className="h-11"><a href="/book" target="_blank" rel="noreferrer"><ExternalLink />דף ההזמנה הציבורי</a></Button>
      </div>
      {list.isLoading ? <p className="text-sm text-muted-foreground py-6">טוען…</p> : list.data.items.length === 0 ? (
        <p className={cn(CARD, "p-8 text-center text-sm text-muted-foreground")}>אין הזמנות בסטטוס הזה.</p>
      ) : (
        <div className="space-y-3">
          {list.data.items.map((b) => <GuestBookingRow key={b.id} booking={b} onChanged={refresh} />)}
          {list.data.has_more && <Button variant="outline" className="h-11 w-full" onClick={() => setLimit(limit + PAGE)}>טעינת הזמנות נוספות</Button>}
        </div>
      )}
    </div>
  );
}