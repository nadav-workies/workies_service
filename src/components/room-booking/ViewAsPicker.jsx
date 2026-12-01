import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import { setViewAs } from "@/lib/viewAs";
import { normName } from "@/lib/roomBooking";

async function loadCustomers() {
  const { items } = await base44.entities.RoomTenant.filter({ customer_status: { $ne: "archived" } }, { sort: "customer_name", limit: 500 });
  const seen = new Set();
  return items.filter((t) => t.customer_name && !seen.has(normName(t.customer_name)) && seen.add(normName(t.customer_name)))
    .map((t) => ({ id: t.id, name: t.customer_name, room: t.room_number || "" }));
}

// Staff only: pick a customer and see the whole app exactly as that customer sees it.
export default function ViewAsPicker({ customers, className }) {
  const own = useQuery({ queryKey: ["view-as-customers"], queryFn: loadCustomers, enabled: !customers });
  const list = customers || own.data || [];
  const pick = (id) => {
    if (id === "guest") return setViewAs({ guest: true, name: "לקוח מזדמן" });
    const c = list.find((x) => x.id === id);
    if (c) setViewAs({ id: c.id, name: c.name, room: c.room });
  };
  return (
    <label className={cn("flex items-center gap-2 rounded-xl border border-border bg-card px-3 h-11 text-sm", className)}>
      <Eye className="w-4 h-4 shrink-0 opacity-70" aria-hidden="true" />
      <span className="sr-only">צפייה כמשתמש</span>
      <select className="flex-1 min-w-0 bg-transparent h-full focus:outline-none [&>option]:text-foreground" value="" onChange={(e) => pick(e.target.value)}>
        <option value="">צפייה כמשתמש… בחרו לקוח</option>
        <option value="guest">לקוח מזדמן (בלי משרד)</option>
        {list.map((c) => <option key={c.id} value={c.id}>{c.name}{c.room ? ` · משרד ${c.room}` : ""}</option>)}
      </select>
    </label>
  );
}