import { Fragment, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { safeHtml } from "@/lib/guestAio";

const prose = "space-y-2 text-sm leading-relaxed [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-bold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pr-5 [&_ul]:list-disc [&_ul]:pr-5 [&_a]:underline";

// The main points, and one box that approves all the documents. Each document's name opens its full text.
export default function AioTerms({ terms, points, accepted, onAccept }) {
  const [open, setOpen] = useState(null);
  const lines = String(points || "").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      {lines.length > 0 && (
        <>
          <h2 className="text-sm font-bold">עיקרי התקנון</h2>
          <ul className="list-disc space-y-1.5 pr-5 text-sm text-muted-foreground">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </>
      )}
      <div className="flex items-start gap-3">
        <input id="aio-terms" type="checkbox" checked={accepted} onChange={(e) => onAccept(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />
        <p className="text-sm">
          <label htmlFor="aio-terms" className="font-medium">קראתי ואני מאשר/ת{terms.length > 0 && " את "}</label>
          {terms.map((t, i) => (
            <Fragment key={t.termId}>
              {i > 0 && ", "}
              <button type="button" onClick={() => setOpen(t)} className="inline-block py-1 font-semibold underline underline-offset-4">{t.title}</button>
            </Fragment>
          ))}
        </p>
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir="rtl" className="max-h-[85vh] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl sm:max-w-2xl">
          <DialogHeader className="pr-6 text-right sm:text-right"><DialogTitle>{open?.title}</DialogTitle></DialogHeader>
          <div className={prose} dangerouslySetInnerHTML={{ __html: safeHtml(open?.html) }} />
        </DialogContent>
      </Dialog>
    </section>
  );
}