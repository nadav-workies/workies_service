import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Panel } from "@/components/mailing-mockup/shared";
import ListFormDialog from "@/components/mailing/hub/ListFormDialog";
import { listRuleText } from "@/lib/mailing";
import { fromSample, styleOf } from "@/lib/mailingFlow";
import StyleChoice from "./StyleChoice";

export default function StepAssign({ m, set, campaigns }) {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(null);
  const lists = useQuery({ queryKey: ["mail", "lists"], queryFn: async () => (await base44.entities.MailList.list({ sort: "-created_date", limit: 200 })).items });
  const list = (lists.data || []).find((l) => l.id === m.list_id);

  // A style brings its own starting text, unless the user already wrote their own.
  function pickStyle(key) {
    const untouched = !m.headline || m.headline === styleOf(m.style)?.sample?.headline;
    set({ style: key, ...(untouched ? fromSample(styleOf(key)) : {}) });
  }

  return <div className="space-y-4">
    <Panel title="1. קמפיין">
      <p className="mb-2 text-sm text-muted-foreground">לאיזה קמפיין שייך הדיוור? בוחרים קמפיין קיים או מקלידים שם חדש.</p>
      <Input value={m.campaign || ""} maxLength={100} onChange={(e) => set({ campaign: e.target.value })} placeholder="לדוגמה: מיטאפ HR דצמבר" />
      {campaigns.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">
        {campaigns.map((c) => <button key={c} type="button" onClick={() => set({ campaign: c })}
          className="rounded-full border bg-muted/50 px-3 py-1 text-xs hover:bg-muted">{c}</button>)}
      </div>}
    </Panel>
    <Panel title="2. עמוד דיוור">
      <p className="mb-3 text-sm text-muted-foreground">העמוד קובע את העיצוב, הצבעים והמבנה של המייל. התוכן נטען ממנו ונערוך אותו בשלב הבא.</p>
      <StyleChoice value={m.style} onPick={pickStyle} />
    </Panel>
    <Panel title="3. רשימת תפוצה" actions={<Button size="sm" variant="outline" onClick={() => setCreating({})}><Plus className="w-4 h-4 ml-1" />רשימה חדשה</Button>}>
      <p className="mb-2 text-sm text-muted-foreground">הדיוור יישלח לכל אנשי הקשר המאושרים לדיוור ברשימה הזו.</p>
      <Select value={m.list_id || ""} onValueChange={(id) => set({ list_id: id, list_name: lists.data.find((l) => l.id === id)?.name || "" })}>
        <SelectTrigger><SelectValue placeholder={lists.isLoading ? "טוען רשימות..." : "בחרו רשימה"} /></SelectTrigger>
        <SelectContent>{(lists.data || []).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
      </Select>
      {list && <p className="mt-2 text-xs text-muted-foreground">{listRuleText(list)}</p>}
      {lists.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">עדיין אין רשימות. צרו רשימה חדשה כדי להמשיך.</p>}
    </Panel>
    <ListFormDialog list={creating} onClose={() => setCreating(null)} onSaved={() => qc.invalidateQueries({ queryKey: ["mail"] })} />
  </div>;
}