import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { ymd } from "@/lib/roomBooking";
import AccountFormDialog from "@/components/room-booking/manage/AccountFormDialog";

export default function ManageAccounts() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(undefined);
  const month = ymd(new Date()).slice(0, 7);
  const accounts = useQuery({ queryKey: ["room-admin-accounts"], queryFn: () => base44.entities.BookingAccount.list({ sort: "name", limit: 500 }) });
  const usage = useQuery({
    queryKey: ["room-admin-usage", month],
    queryFn: () => base44.entities.SpaceBooking.aggregate({
      query: { payment_method: "credits", status: { $in: ["confirmed", "pending_approval"] }, date: { $gte: `${month}-01`, $lte: `${month}-31` } },
      groupBy: "account_id", sum: ["credits"],
    }),
  });
  const used = Object.fromEntries((usage.data?.rows || []).map((r) => [r.account_id, r.sum_credits]));
  const rows = accounts.data?.items || [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground max-w-2xl">לכל לקוח הקצאת קרדיטים חודשית. לקוח שזוהה אוטומטית ממאגר הלקוחות נוסף לכאן עם הקצאת ברירת המחדל שבכללי ההזמנה.</p>
        <Button className="h-11" onClick={() => setEditing(null)}><Plus />הוספת לקוח</Button>
      </div>
      {accounts.isLoading ? <p className="text-sm text-muted-foreground py-6">טוען…</p> : !rows.length ? (
        <p className="rounded-2xl bg-card border border-border p-8 text-center text-sm text-muted-foreground">עוד לא הוגדרו לקוחות להזמנות.</p>
      ) : (
        <div className="rounded-2xl bg-card border border-border overflow-x-auto">
          <table className="w-full text-sm min-w-[620px]">
            <thead>
              <tr className="text-xs text-muted-foreground border-b border-border">
                {["לקוח", "משרד", "הקצאה חודשית", "נוצלו החודש", "חריגות", ""].map((h, i) => <th key={i} className="text-start font-normal px-4 py-2.5">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-semibold">{a.name}{a.is_active === false && <span className="text-muted-foreground font-normal"> · לא פעיל</span>}</td>
                  <td className="px-4 py-3">{a.room_number || "—"}</td>
                  <td className="px-4 py-3 tabular-nums">{a.monthly_credits || 0}</td>
                  <td className="px-4 py-3 tabular-nums">{used[a.id] || 0}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {[a.max_advance_days && `עד ${a.max_advance_days} ימים מראש`, a.max_consecutive_hours && `עד ${a.max_consecutive_hours} שעות ברצף`].filter(Boolean).join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3 text-end"><button className="font-semibold underline px-2 py-2" onClick={() => setEditing(a)}>עריכה</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing !== undefined && (
        <AccountFormDialog account={editing} onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); qc.invalidateQueries({ queryKey: ["room-admin-accounts"] }); }} />
      )}
    </div>
  );
}