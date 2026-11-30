import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CARD, TAG, TERMS_DOCS, stamp } from "@/lib/bookingAdmin";
import TermsEditor from "@/components/room-booking/manage/TermsEditor";

export default function TermsPanel() {
  const qc = useQueryClient();
  const [type, setType] = useState(null);
  const { data, isLoading } = useQuery({ queryKey: ["room-admin-terms"], queryFn: () => base44.entities.BookingTerms.list({ sort: "-version", limit: 300 }) });
  if (isLoading) return <p className="text-sm text-muted-foreground py-6">טוען…</p>;
  const latest = (t) => data.items.find((d) => d.doc_type === t);
  const doc = TERMS_DOCS.find((d) => d.type === type);

  return (
    <div className="space-y-4">
      <ul className={cn(CARD, "divide-y divide-border overflow-hidden")}>
        {TERMS_DOCS.map((d) => {
          const cur = latest(d.type);
          return (
            <li key={d.type} className={cn("p-4 flex flex-wrap items-center justify-between gap-3 transition-colors", type === d.type && "bg-accent")}>
              <div className="min-w-0">
                <p className="font-bold">{d.title}</p>
                <p className="text-sm text-muted-foreground">
                  {cur ? `גרסה ${cur.version} · ${stamp(cur.created_date)} · חל על: ${d.applies} · ${cur.requires_consent === false ? "בלי אישור" : "אישור נדרש"}` : `חל על: ${d.applies}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn(TAG, cur ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>{cur ? "פורסם" : "טרם נכתב"}</span>
                <Button variant="outline" className="h-11" onClick={() => setType(d.type)}>עריכה</Button>
              </div>
            </li>
          );
        })}
      </ul>
      {doc && <TermsEditor key={doc.type} doc={doc} current={latest(doc.type)} onClose={() => setType(null)} onSaved={() => qc.invalidateQueries({ queryKey: ["room-admin-terms"] })} />}
    </div>
  );
}