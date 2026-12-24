import { useRef } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import GuideShareButtons from "@/components/guide/GuideShareButtons";

export default function GuideItem({ item, staff }) {
  const video = useRef(null);
  const jump = (start) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = start;
    v.play().catch(() => {});
    v.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <article className="p-4 space-y-3">
      <div>
        <h2 className="font-bold">{item.title}{staff && item.audience === "staff" && <span className="mr-2 text-[11px] font-normal rounded-full bg-muted px-2 py-0.5">לצוות בלבד</span>}</h2>
        {item.summary && <p className="text-sm text-muted-foreground mt-1">{item.summary}</p>}
      </div>
      {item.video_url
        ? <video ref={video} src={`${item.video_url}#t=0.1`} controls playsInline preload="metadata" className="w-full max-h-[70vh] rounded-lg bg-black" />
        : <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">הסרטון עדיין לא הועלה.</p>}
      {item.video_url && item.chapters?.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="קפיצה לשלב">
          {item.chapters.map((c, i) => <Button key={i} type="button" variant="outline" size="sm" className="h-10" onClick={() => jump(c.start)}>{i + 1}. {c.label}</Button>)}
        </div>
      )}
      {item.steps?.length > 0 && <ol className="list-decimal pr-5 space-y-1 text-sm leading-relaxed">{item.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
      {staff && <GuideShareButtons item={item} />}
      {item.shortcut_path && <Button asChild className="h-11"><Link to={item.shortcut_path}>{item.shortcut_label || "מעבר למסך"}</Link></Button>}
    </article>
  );
}
