import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { Copy, ExternalLink, Link2, Link2Off, Loader2 } from "lucide-react";

export const guideShareUrl = (token) => `${window.location.origin}/g/${token}`;
const errorText = (e) => e?.response?.data?.error || e?.data?.error || e?.message || "אירעה שגיאה";

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
    const ok = document.execCommand("copy"); t.remove(); return ok;
  }
}

// Staff-only: a share link that opens this one guide without sign-in, also for staff-only guides.
export default function GuideShareButtons({ item }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const on = !!(item.share_enabled && item.share_token);
  const url = on ? guideShareUrl(item.share_token) : "";

  const call = async (action) => {
    setBusy(true);
    try {
      const { data } = await base44.functions.invoke("guideShare", { action, id: item.id });
      await qc.invalidateQueries({ queryKey: ["guide-videos"] });
      return data;
    } catch (e) { toast({ title: "הפעולה נכשלה", description: errorText(e), variant: "destructive" }); return null; }
    finally { setBusy(false); }
  };

  const createAndCopy = async () => {
    const data = await call("enable");
    if (!data?.share_token) return;
    const ok = await copy(guideShareUrl(data.share_token));
    toast({ title: ok ? "הקישור הועתק" : "הקישור מוכן", description: "כל מי שמקבל את הקישור יכול לצפות בסרטון בלי להתחבר." });
  };
  const copyLink = async () => toast({ title: (await copy(url)) ? "הקישור הועתק" : "לא הצלחנו להעתיק", description: url });
  const stop = async () => { if (await call("disable")) toast({ title: "השיתוף בוטל", description: "הקישור הקודם לא ייפתח יותר." }); };

  if (!item.video_url) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 p-2">
      {busy && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
      {!on && <Button type="button" variant="outline" size="sm" className="h-10" disabled={busy} onClick={createAndCopy}><Link2 className="w-4 h-4 ml-1" />יצירת קישור לשיתוף</Button>}
      {on && <>
        <span className="text-xs font-medium text-primary px-1">משותף בקישור</span>
        <Button type="button" variant="outline" size="sm" className="h-10" disabled={busy} onClick={copyLink}><Copy className="w-4 h-4 ml-1" />העתקת קישור</Button>
        <Button asChild variant="outline" size="sm" className="h-10"><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 ml-1" />פתיחה</a></Button>
        <Button type="button" variant="ghost" size="sm" className="h-10 text-muted-foreground" disabled={busy} onClick={stop}><Link2Off className="w-4 h-4 ml-1" />ביטול שיתוף</Button>
      </>}
    </div>
  );
}
