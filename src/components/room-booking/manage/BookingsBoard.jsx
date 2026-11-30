import { useEffect, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { FIELD, GROUPS, bookingApi, ymd } from "@/lib/roomBooking";
import BookingCard from "@/components/room-booking/manage/BookingCard";

const today = ymd(new Date());
const CHIPS = [
  { key: "all", label: "הכל", query: {} },
  { key: "attention", label: "דורשות טיפול", query: { status: "pending_approval" } },
  { key: "awaiting", label: "ממתינות לתשלום", query: { status: "awaiting_payment" } },
  { key: "approved", label: "אושרו", query: { status: "confirmed", date: { $gte: today } } },
  { key: "done", label: "התקיימו", query: { status: "confirmed", date: { $lt: today } } },
  { key: "closed", label: "בוטלו ונדחו", query: { status: { $in: ["cancelled", "rejected"] } } },
];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default function BookingsBoard() {
  const qc = useQueryClient();
  const [chip, setChip] = useState("all");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [group, setGroup] = useState("");
  const [limit, setLimit] = useState(30);
  useEffect(() => { const t = setTimeout(() => setTerm(search.trim()), 300); return () => clearTimeout(t); }, [search]);

  const spaces = useQuery({ queryKey: ["room-admin-spaces"], queryFn: () => base44.entities.BookingSpace.list({ sort: "sort_order", limit: 200 }) });
  const counts = useQuery({ queryKey: ["room-admin-bookings", "counts"], queryFn: () => Promise.all(CHIPS.map((c) => base44.entities.SpaceBooking.count(c.query))) });
  const query = { ...CHIPS.find((c) => c.key === chip).query };
  if (term) query.$or = ["booking_number", "user_name", "account_name", "user_email"].map((f) => ({ [f]: { $regex: escapeRe(term), $options: "i" } }));
  if (group) query.space_id = { $in: (spaces.data?.items || []).filter((s) => s.group === group).map((s) => s.id) };
  const list = useQuery({
    queryKey: ["room-admin-bookings", "list", chip, term, group, limit],
    queryFn: () => base44.entities.SpaceBooking.filter(query, { sort: "-date", limit }),
    placeholderData: keepPreviousData,
  });

  const onAction = async (action, payload, message) => {
    try {
      await bookingApi(action, payload);
      toast({ title: message });
      qc.invalidateQueries({ queryKey: ["room-admin-bookings"] });
      qc.invalidateQueries({ queryKey: ["room-calendar"] });
      return true;
    } catch (err) {
      toast({ title: err.message, variant: "destructive" });
      return false;
    }
  };
  const items = list.data?.items || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="סינון לפי סטטוס">
        {CHIPS.map((c, i) => (
          <button key={c.key} type="button" aria-pressed={chip === c.key} onClick={() => { setChip(c.key); setLimit(30); }}
            className={cn("h-11 ps-4 pe-2 rounded-full border text-sm font-medium inline-flex items-center gap-2 transition-colors", chip === c.key ? "bg-foreground text-background border-foreground" : "bg-card border-input text-foreground hover:border-foreground")}>
            {c.label}
            <span className={cn("min-w-7 h-7 px-2 rounded-full text-xs font-bold inline-flex items-center justify-center tabular-nums", chip === c.key ? "bg-primary text-primary-foreground" : "bg-muted text-foreground")}>{counts.data?.[i] ?? "·"}</span>
          </button>
        ))}
      </div>
      <div className="rounded-2xl bg-card border border-border p-3 flex flex-col sm:flex-row sm:items-center gap-2">
        <label htmlFor="bk-search" className="sr-only">חיפוש הזמנה</label>
        <input id="bk-search" type="search" className={cn(FIELD, "sm:flex-1")} placeholder="חיפוש: מספר הזמנה, שם או מייל" value={search} onChange={(e) => setSearch(e.target.value)} />
        <label htmlFor="bk-group" className="sr-only">סוג חלל</label>
        <select id="bk-group" className={cn(FIELD, "sm:w-56")} value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="">כל הסוגים</option>
          {GROUPS.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
        </select>
        <p className="text-sm text-muted-foreground whitespace-nowrap px-2 tabular-nums" aria-live="polite">{items.length}{list.data?.has_more ? "+" : ""} הזמנות</p>
      </div>
      {list.isLoading ? <p className="text-sm text-muted-foreground py-6">טוען…</p> : !items.length ? (
        <p className="rounded-2xl bg-card border border-border p-10 text-center text-sm text-muted-foreground">אין הזמנות שמתאימות לסינון הזה.</p>
      ) : items.map((b) => <BookingCard key={b.id} b={b} today={today} onAction={onAction} />)}
      {list.data?.has_more && <Button variant="outline" className="h-11" onClick={() => setLimit(limit + 30)}>הצגת הזמנות נוספות</Button>}
    </div>
  );
}