import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { BookOpen, ChevronDown, Folder, Loader2 } from "lucide-react";
import GuideItem from "@/components/guide/GuideItem";
import { canSeeStaffGuides } from "@/lib/permissions";
import { useViewAs } from "@/lib/viewAs";

export const GUIDE_FOLDERS = ["הזמנת חדרים", "קריאות שירות", "מיזוג אוויר", "מולטימדיה באיבנט", "טלוויזיות ומסכים"];

export default function Guide() {
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(null);
  const viewAs = useViewAs();
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["guide-videos"],
    queryFn: () => base44.entities.GuideVideo.list("order", 200),
  });
  const staff = canSeeStaffGuides(user) && !viewAs;
  const items = data.filter((v) => v.published !== false && (staff || v.audience === "all"));
  const folders = [...new Set([...GUIDE_FOLDERS, ...items.map((v) => v.folder)])]
    .map((name) => ({ name, items: items.filter((v) => v.folder === name) }))
    .filter((f) => f.items.length);

  if (isLoading) return <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (error) return <p role="alert" className="py-16 text-center text-destructive">המדריך לא נטען. נסו לרענן.</p>;

  return (
    <div className="max-w-3xl mx-auto space-y-4" dir="rtl">
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2"><BookOpen className="w-5 h-5" />מדריך למשתמש</h1>
        <p className="text-sm text-muted-foreground mt-1">בוחרים נושא. בכל נושא יש סרטון קצר, קפיצה ישירה לכל שלב והסבר כתוב.</p>
      </div>
      {folders.map((f) => (
        <section key={f.name} className="rounded-xl border bg-card overflow-hidden">
          <button type="button" aria-expanded={open === f.name} onClick={() => setOpen(open === f.name ? null : f.name)}
            className="w-full flex items-center justify-between gap-2 p-4 min-h-12 text-right font-semibold">
            <span className="flex items-center gap-2"><Folder className="w-4 h-4 text-primary" />{f.name}<span className="text-xs font-normal text-muted-foreground">{f.items.length}</span></span>
            <ChevronDown className={`w-4 h-4 transition-transform ${open === f.name ? "rotate-180" : ""}`} />
          </button>
          {open === f.name && <div className="border-t divide-y">{f.items.map((v) => <GuideItem key={v.id} item={v} staff={staff} />)}</div>}
        </section>
      ))}
      {!folders.length && <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">אין עדיין מדריכים להצגה.</p>}
    </div>
  );
}
