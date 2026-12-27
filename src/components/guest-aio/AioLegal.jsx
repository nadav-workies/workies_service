import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSpaces, useSpace, safeHtml } from "@/lib/guestAio";
import { ACCESSIBILITY_STATEMENT_URL } from "@/components/a11y/AccessibilityMenu";

const prose = "space-y-2 text-sm leading-relaxed [&_h2]:text-base [&_h2]:font-bold [&_h3]:font-bold [&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pr-5 [&_ul]:list-disc [&_ul]:pr-5 [&_a]:underline";
const link = "inline-flex min-h-11 items-center text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground";

// Footer links: the terms documents from AIO (they are the same for every space, read from the first one),
// and the accessibility statement when AIO sends its address.
export default function AioLegal({ texts }) {
  const [open, setOpen] = useState(null);
  const catalog = useSpaces();
  const first = catalog.data?.spaces?.[0]?.spaceId;
  const info = useSpace(first);
  const terms = info.data?.terms || [];
  const given = texts?.accessibilityUrl || ACCESSIBILITY_STATEMENT_URL || "";
  const access = /^https:\/\//.test(given) ? given : null;
  if (!terms.length && !access) return null;
  return (
    <nav aria-label="מסמכים" className="flex flex-wrap gap-x-4">
      {terms.map((t) => (
        <button key={t.termId} type="button" onClick={() => setOpen(t)} className={link}>{t.title}</button>
      ))}
      {access && <a href={access} target="_blank" rel="noreferrer" className={link}>הצהרת נגישות</a>}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent dir="rtl" className="max-h-[85vh] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl sm:max-w-2xl">
          <DialogHeader className="pr-6 text-right sm:text-right"><DialogTitle>{open?.title}</DialogTitle></DialogHeader>
          <div className={prose} dangerouslySetInnerHTML={{ __html: safeHtml(open?.html) }} />
        </DialogContent>
      </Dialog>
    </nav>
  );
}
