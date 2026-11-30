import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { GROUPS, creditsLabel } from "@/lib/roomBooking";
import SpaceFormDialog from "@/components/room-booking/manage/SpaceFormDialog";

const MODE = { instant: "הזמנה מיידית", approval: "באישור הצוות", quote_only: "בתיאום עם הצוות" };

export default function ManageSpaces() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(undefined);
  const { data, isLoading } = useQuery({ queryKey: ["room-admin-spaces"], queryFn: () => base44.entities.BookingSpace.list({ sort: "sort_order", limit: 200 }) });
  const spaces = data?.items || [];
  const saved = () => { setEditing(undefined); qc.invalidateQueries({ queryKey: ["room-admin-spaces"] }); qc.invalidateQueries({ queryKey: ["room-calendar"] }); };

  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button className="h-11" onClick={() => setEditing(null)}><Plus />חלל חדש</Button></div>
      {isLoading ? <p className="text-sm text-muted-foreground py-6">טוען…</p> : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {spaces.map((s) => (
            <article key={s.id} className="rounded-2xl bg-card border border-border overflow-hidden flex flex-col">
              <div className="h-28 bg-muted" style={{ borderTop: `4px solid ${s.color || "transparent"}` }}>
                {s.images?.[0] && <img src={s.images[0]} alt="" className="w-full h-full object-cover" />}
              </div>
              <div className="p-4 space-y-1 flex-1">
                <p className="font-bold">{s.name}{s.is_active === false && <span className="text-muted-foreground font-normal"> · מושבת</span>}</p>
                <p className="text-sm text-muted-foreground">
                  {[GROUPS.find((g) => g.key === s.group)?.label, s.capacity && `עד ${s.capacity}`, s.booking_unit === "day" ? "יום שלם" : "לפי שעה"].filter(Boolean).join(" · ")}
                </p>
                <p className="text-sm">
                  {[MODE[s.booking_mode], s.credits_eligible ? `${creditsLabel(s.credit_rate ?? 1)} ${s.booking_unit === "day" ? "ליום" : "לשעה"}` : "ללא קרדיטים", s.tenant_self_booking === false && "סגור להזמנה עצמית", s.tenant_default_visible === false && "מוסתר מלקוחות", `${s.images?.length || 0} תמונות`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="px-4 pb-4"><Button variant="outline" className="h-11 w-full" onClick={() => setEditing(s)}>עריכה</Button></div>
            </article>
          ))}
        </div>
      )}
      {editing !== undefined && <SpaceFormDialog space={editing} spaces={spaces} onClose={() => setEditing(undefined)} onSaved={saved} />}
    </div>
  );
}