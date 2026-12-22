import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { BookOpen, Loader2, Upload } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

// מי רואה כל מדריך, והחלפת קובץ הסרטון. לאדמין בלבד (גם ברמת ה-RLS).
export default function GuideAccess() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(null);
  const { data = [] } = useQuery({ queryKey: ["guide-videos"], queryFn: () => base44.entities.GuideVideo.list("order", 200) });

  const save = async (v, patch) => {
    setBusy(v.id);
    try {
      await base44.entities.GuideVideo.update(v.id, patch);
      await qc.invalidateQueries({ queryKey: ["guide-videos"] });
      toast({ title: "נשמר" });
    } catch (e) { toast({ title: "השמירה נכשלה", description: e.message, variant: "destructive" }); }
    finally { setBusy(null); }
  };
  const upload = async (v, file) => {
    if (!file) return;
    setBusy(v.id);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      await save(v, { video_url: file_url, published: true });
    } catch (e) { toast({ title: "ההעלאה נכשלה", description: e.message, variant: "destructive" }); setBusy(null); }
  };

  return (
    <section className="rounded-xl border bg-card">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 p-4 text-right font-semibold">
        <BookOpen className="w-4 h-4" />מדריך למשתמש: מי רואה כל סרטון
      </button>
      {open && <div className="border-t divide-y">
        {data.map((v) => (
          <div key={v.id} className="flex flex-wrap items-center gap-2 p-3">
            <div className="flex-1 min-w-40">
              <p className="text-sm font-medium">{v.title}</p>
              <p className="text-xs text-muted-foreground">{v.folder}{!v.video_url && " · אין סרטון"}</p>
            </div>
            {busy === v.id && <Loader2 className="w-4 h-4 animate-spin" />}
            <select aria-label={`מי רואה: ${v.title}`} className="h-10 rounded-md border bg-background px-2 text-sm" value={v.audience} disabled={busy === v.id} onChange={(e) => save(v, { audience: e.target.value })}>
              <option value="all">כל המשתמשים</option>
              <option value="staff">צוות ומנהלים בלבד</option>
            </select>
            <label className="h-10 inline-flex items-center gap-1 rounded-md border px-3 text-sm cursor-pointer">
              <Upload className="w-4 h-4" />{v.video_url ? "החלפת סרטון" : "העלאת סרטון"}
              <input type="file" accept="video/*" className="hidden" onChange={(e) => upload(v, e.target.files?.[0])} />
            </label>
          </div>
        ))}
      </div>}
    </section>
  );
}
