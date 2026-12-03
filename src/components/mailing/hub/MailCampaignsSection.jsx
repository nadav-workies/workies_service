import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { PageHeader } from "@/components/mailing-mockup/shared";
import { STEPS } from "@/lib/mailingFlow";
import NewMailingButton from "@/components/mailing/campaign/NewMailingButton";
import MailingsTable from "@/components/mailing/campaign/MailingsTable";
import MailingWizard from "@/components/mailing/campaign/MailingWizard";

export default function MailCampaignsSection() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ["mail", "mailings"], enabled: !id, queryFn: async () => (await base44.entities.Mailing.list({ sort: "-updated_date", limit: 200 })).items });
  if (id) return <MailingWizard id={id} />;
  return <div className="space-y-4">
    <PageHeader title="דיוורים" subtitle="כל הדיוורים במקום אחד: טיוטות, דיוורים בשליחה ודיוורים שנשלחו." actions={<NewMailingButton />} />
    <ol className="grid gap-2 sm:grid-cols-3">
      {STEPS.map((s) => <li key={s.n} className="flex items-center gap-3 rounded-xl border bg-card p-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{s.n}</span>
        <span><span className="block text-sm font-semibold">{s.label}</span><span className="block text-xs text-muted-foreground">{s.hint}</span></span>
      </li>)}
    </ol>
    {q.isLoading ? <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      : q.data?.length ? <MailingsTable rows={q.data} />
        : <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">עדיין לא נוצרו דיוורים. לחצו על ״פתיחת דיוור חדש״ כדי להתחיל.</p>}
  </div>;
}