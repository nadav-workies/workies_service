import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Send, Mail } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Bar, Panel, Pill, Stat } from "@/components/mailing-mockup/shared";
import { toast } from "@/components/ui/use-toast";
import { formatDate } from "@/components/messages/messageConfig";
import { styleOf } from "@/lib/mailingFlow";
import MailingPreview from "./MailingPreview";

const n = (v) => (v || 0).toLocaleString("he-IL");
const errText = (e) => e.response?.data?.error || "נסו שוב בעוד רגע.";

function Summary({ m }) {
  const rows = [["קמפיין", m.campaign], ["עמוד דיוור", styleOf(m.style)?.name], ["רשימה", m.list_name], ["כותרת", m.headline]];
  return <dl className="grid gap-2 text-sm sm:grid-cols-2">
    {rows.map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>)}
  </dl>;
}

// Step 3 while drafting; the same place shows the results after sending.
export default function StepSend({ m, onResult }) {
  const [busy, setBusy] = useState(false), [testing, setTesting] = useState(false), [ok, setOk] = useState(false);
  const sentOut = m.status === "sent", sending = m.status === "sending";
  const rec = useQuery({
    queryKey: ["mail", "recipients", m.id, m.list_id], enabled: !sentOut,
    queryFn: async () => (await base44.functions.invoke("mailingSend", { action: "recipients", id: m.id })).data,
  });

  async function test() {
    setTesting(true);
    try {
      const { data } = await base44.functions.invoke("mailingSend", { action: "test", id: m.id });
      if (data.sent) toast({ title: "מייל הבדיקה נשלח", description: `נשלח אל ${data.to}` });
      else toast({ title: "המייל לא נשלח", description: data.message || "הכתובת חסומה לדיוור.", variant: "destructive" });
    } catch (e) { toast({ title: "השליחה נכשלה", description: errText(e), variant: "destructive" }); }
    setTesting(false);
  }

  async function send() {
    setBusy(true);
    try {
      let cur;
      do {
        cur = (await base44.functions.invoke("mailingSend", { action: "send_batch", id: m.id })).data.mailing;
        onResult(cur);
      } while (cur.status === "sending");
      toast({ title: "הדיוור נשלח", description: `${n(cur.sent_count)} נמענים קיבלו את המייל.` });
    } catch (e) { toast({ title: "השליחה נעצרה", description: `${errText(e)} אפשר להמשיך מאותו מקום.`, variant: "destructive" }); }
    setBusy(false);
  }

  const done = (m.sent_count || 0) + (m.skipped_count || 0) + (m.failed_count || 0);
  const count = rec.data?.count;
  return <div className="space-y-4">
    <Panel title="סיכום הדיוור"><Summary m={m} /></Panel>
    {(sentOut || sending) && <Panel title={sentOut ? "תוצאות השליחה" : "שליחה בתהליך"} actions={<Pill tone={sentOut ? "green" : "yellow"}>{sentOut ? `נשלח ב-${formatDate(m.sent_at)}` : "בשליחה"}</Pill>}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="נמענים מאושרים" value={n(m.total)} /><Stat label="נשלחו" value={n(m.sent_count)} tone="orange" />
        <Stat label="דולגו (חסומים)" value={n(m.skipped_count)} /><Stat label="נכשלו" value={n(m.failed_count)} />
      </div>
      {sending && <div className="mt-3 space-y-1"><Bar value={done} max={m.total} /><p className="text-xs text-muted-foreground">טופלו {n(done)} מתוך {n(m.total)}</p></div>}
    </Panel>}
    {!sentOut && <Panel title="בדיקה לפני שליחה">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {rec.isLoading ? <Loader2 className="h-5 w-5 animate-spin text-primary" /> : <Stat label="יקבלו את הדיוור" value={n(count)} hint="אנשי קשר מאושרים לדיוור ברשימה. מי שהסיר את עצמו או חסום לא נכלל." tone="orange" />}
          <Button variant="outline" onClick={test} disabled={testing}>{testing ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Mail className="w-4 h-4 ml-1" />}שליחת מייל בדיקה אליי</Button>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={ok} onCheckedChange={(v) => setOk(v === true)} className="mt-0.5" />
            <span>בדקתי את התוכן ואני מאשר/ת שליחה ל-{n(count)} נמענים.</span>
          </label>
          <Button onClick={send} disabled={busy || (!sending && (!ok || !count))}>
            {busy ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Send className="w-4 h-4 ml-1" />}{sending ? "המשך שליחה" : "שליחה לכל הרשימה"}
          </Button>
          {count === 0 && <p className="text-sm text-destructive">אין ברשימה הזו נמענים מאושרים. חזרו לשלב 1 ובחרו רשימה אחרת.</p>}
        </div>
        <MailingPreview m={m} />
      </div>
    </Panel>}
    {sentOut && <Panel title="המייל שנשלח"><MailingPreview m={m} /></Panel>}
  </div>;
}