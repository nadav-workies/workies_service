import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CARD, TAG, addonPrice } from "@/lib/bookingAdmin";
import AddonForm from "@/components/room-booking/manage/AddonForm";

export default function AddonsPanel() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(undefined);
  const addons = useQuery({ queryKey: ["room-admin-addons"], queryFn: () => base44.entities.BookingAddon.list({ sort: "sort_order", limit: 200 }) });
  const spaces = useQuery({ queryKey: ["room-admin-spaces"], queryFn: () => base44.entities.BookingSpace.list({ sort: "sort_order", limit: 200 }) });
  if (addons.isLoading || spaces.isLoading) return <p className="text-sm text-muted-foreground py-6">טוען…</p>;
  const names = Object.fromEntries(spaces.data.items.map((s) => [s.id, s.name]));
  const saved = () => { setEditing(undefined); qc.invalidateQueries({ queryKey: ["room-admin-addons"] }); };

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button className="h-11" onClick={() => setEditing(null)}><Plus />תוספת חדשה</Button></div>
      {!addons.data.items.length ? <p className={cn(CARD, "p-10 text-center text-sm text-muted-foreground")}>עדיין אין תוספות.</p> : (
        <ul className={cn(CARD, "divide-y divide-border overflow-hidden")}>
          {addons.data.items.map((a) => {
            const linked = (a.space_ids || []).map((id) => names[id]).filter(Boolean);
            const tag = !linked.length ? ["חסר שיוך", "bg-red-100 text-red-800"] : a.is_active ? ["פעילה", "bg-emerald-100 text-emerald-800"] : ["מושבתת", "bg-muted text-muted-foreground"];
            return (
              <li key={a.id} className={cn("p-4 flex items-center justify-between gap-3 transition-colors", editing?.id === a.id && "bg-accent")}>
                <div className="min-w-0">
                  <p className="font-bold">{a.name}</p>
                  <p className="text-sm text-muted-foreground truncate">{addonPrice(a)} · {linked.length ? linked.join(", ") : "לא משויכת למוצר"}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn(TAG, tag[1])}>{tag[0]}</span>
                  <Button variant="outline" className="h-11" onClick={() => setEditing(a)}>עריכה</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing !== undefined && <AddonForm key={editing?.id || "new"} addon={editing} spaces={spaces.data.items} count={addons.data.items.length} onClose={() => setEditing(undefined)} onSaved={saved} />}
    </div>
  );
}