import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

const LOGO = "https://base44.app/api/apps/6a1d5a36316988d9f113f88e/files/mp/public/6a1d5a36316988d9f113f88e/e07d42dc38391f279dff45ae14adef04_logo.png";

// Public page for one user-guide video, opened from a share link (/g/:token).
export default function GuideShare() {
  const { token } = useParams();
  const [guide, setGuide] = useState(null);
  const [state, setState] = useState("loading");
  const video = useRef(null);

  useEffect(() => {
    base44.functions.invoke("guideShare", { action: "load", token })
      .then(({ data }) => { if (data?.ok) { setGuide(data.guide); setState("ready"); } else setState("invalid"); })
      .catch(() => setState("invalid"));
  }, [token]);

  useEffect(() => { if (guide) document.title = `${guide.title} | Workies`; }, [guide]);

  const jump = (start) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = start;
    v.play().catch(() => {});
    v.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 px-4 h-16">
          <img src={LOGO} alt="Workies" className="h-8 w-auto" />
          <span className="text-sm text-muted-foreground">מדריך הפעלה</span>
        </div>
      </header>
      <main className="max-w-3xl mx-auto p-4 space-y-4">
        {state === "loading" && <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>}
        {state === "invalid" && (
          <div role="alert" className="rounded-xl border border-dashed p-10 text-center space-y-2">
            <p className="font-semibold">הקישור לא פעיל</p>
            <p className="text-sm text-muted-foreground">ייתכן שהשיתוף בוטל. בקשו קישור חדש מצוות Workies.</p>
          </div>
        )}
        {state === "ready" && guide && (
          <article className="rounded-xl border bg-card p-4 space-y-4">
            <div>
              {guide.folder && <p className="text-xs text-muted-foreground">{guide.folder}</p>}
              <h1 className="text-xl font-bold mt-1">{guide.title}</h1>
              {guide.summary && <p className="text-sm text-muted-foreground mt-1">{guide.summary}</p>}
            </div>
            <video ref={video} src={`${guide.video_url}#t=0.1`} controls playsInline preload="metadata" className="w-full max-h-[75vh] rounded-lg bg-black" />
            {guide.chapters?.length > 0 && (
              <div className="flex flex-wrap gap-2" aria-label="קפיצה לשלב">
                {guide.chapters.map((c, i) => <Button key={i} type="button" variant="outline" size="sm" className="h-10" onClick={() => jump(c.start)}>{i + 1}. {c.label}</Button>)}
              </div>
            )}
            {guide.steps?.length > 0 && <ol className="list-decimal pr-5 space-y-1 text-sm leading-relaxed">{guide.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
          </article>
        )}
      </main>
    </div>
  );
}
