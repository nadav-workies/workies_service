import { useQueryClient } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { setViewAs } from "@/lib/viewAs";

// Staff only: pick a customer and see the booking area exactly as that customer sees it.
export default function ViewAsPicker({ customers = [] }) {
  const qc = useQueryClient();
  const pick = (id) => {
    const c = customers.find((x) => x.id === id);
    if (!c) return;
    setViewAs({ id: c.id, name: c.name });
    qc.invalidateQueries({ queryKey: ["room-calendar"] });
    qc.invalidateQueries({ queryKey: ["room-history"] });
  };
  return (
    <label className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 h-11 text-sm">
      <Eye className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">צפייה כלקוח</span>
      <select className="flex-1 min-w-0 bg-transparent h-full focus:outline-none" value="" onChange={(e) => pick(e.target.value)}>
        <option value="">צפייה כלקוח… בחרו לקוח</option>
        {customers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.room ? ` · משרד ${c.room}` : ""}</option>)}
      </select>
    </label>
  );
}