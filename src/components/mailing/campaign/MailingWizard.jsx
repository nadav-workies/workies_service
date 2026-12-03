import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ArrowLeft, Loader2, Save } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/mailing-mockup/shared";
import { toast } from "@/components/ui/use-toast";
import { STATUS, assignIssue, contentIssue, pick } from "@/lib/mailingFlow";
import MailingStepper from "./MailingStepper";
import StepAssign from "./StepAssign";
import StepContent from "./StepContent";
import StepSend from "./StepSend";

const RESULT_FIELDS = ["status", "total", "sent_count", "skipped_count", "failed_count", "last_email", "sent_at"];

export default function MailingWizard({ id }) {
  const qc = useQueryClient();
  const [m, setM] = useState(null), [step, setStep] = useState(1), [saving, setSaving] = useState(false);
  const loaded = useQuery({ queryKey: ["mail", "mailing", id], queryFn: () => base44.entities.Mailing.get(id).catch(() => null), staleTime: Infinity });
  const all = useQuery({ queryKey: ["mail", "mailings"], queryFn: async () => (await base44.entities.Mailing.list({ sort: "-created_date", limit: 200 })).items });
  useEffect(() => { if (loaded.data && !m) { setM(loaded.data); setStep(loaded.data.status === "draft" ? loaded.data.step || 1 : 3); } }, [loaded.data, m]);

  if (loaded.isLoading || (loaded.data && !m)) return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  if (!loaded.data) return <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">הדיוור לא נמצא. <Link to="/mailing/campaigns" className="text-primary underline">חזרה לרשימת הדיוורים</Link></p>;

  const set = (patch) => setM((x) => ({ ...x, ...patch }));
  const locked = m.status !== "draft";
  const issue = step === 1 ? assignIssue(m) : step === 2 ? contentIssue(m) : "";
  const campaigns = [...new Set((all.data || []).map((x) => x.campaign).filter(Boolean))].slice(0, 8);

  async function save(next, quiet) {
    setSaving(true);
    try {
      await base44.entities.Mailing.update(id, { ...pick(m), step: next });
      qc.invalidateQueries({ queryKey: ["mail", "mailings"] });
      if (!quiet) toast({ title: "הטיוטה נשמרה" });
      return true;
    } catch { toast({ title: "השמירה נכשלה", description: "נסו שוב.", variant: "destructive" }); return false; }
    finally { setSaving(false); }
  }
  async function go(next) {
    if (next > step && issue) return toast({ title: issue, variant: "destructive" });
    if (!locked && !(await save(next, true))) return;
    setStep(next);
  }
  const onResult = (r) => { setM((x) => ({ ...x, ...Object.fromEntries(RESULT_FIELDS.map((f) => [f, r[f]])) })); qc.invalidateQueries({ queryKey: ["mail", "mailings"] }); };

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="sm"><Link to="/mailing/campaigns"><ArrowRight className="w-4 h-4 ml-1" />כל הדיוורים</Link></Button>
        <Pill tone={STATUS[m.status]?.tone}>{STATUS[m.status]?.label}</Pill>
      </div>
      {!locked && <Button variant="outline" size="sm" onClick={() => save(step)} disabled={saving}>{saving ? <Loader2 className="w-4 h-4 ml-1 animate-spin" /> : <Save className="w-4 h-4 ml-1" />}שמירת טיוטה</Button>}
    </div>
    {!locked && <MailingStepper step={step} onGo={go} />}
    {step === 1 && !locked && <StepAssign m={m} set={set} campaigns={campaigns} />}
    {step === 2 && !locked && <StepContent m={m} set={set} />}
    {step === 3 && <StepSend m={m} onResult={onResult} />}
    {!locked && <div className="flex items-center justify-between gap-3">
      <Button variant="outline" disabled={step === 1} onClick={() => go(step - 1)}><ArrowRight className="w-4 h-4 ml-1" />הקודם</Button>
      {issue && <p className="text-sm text-muted-foreground">{issue}</p>}
      {step < 3 && <Button onClick={() => go(step + 1)} disabled={saving}>הבא<ArrowLeft className="w-4 h-4 mr-1" /></Button>}
    </div>}
  </div>;
}