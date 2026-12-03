import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAIL_STYLES } from "@/lib/mailTemplates";

export default function StyleChoice({ value, onPick, disabled }) {
  return <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="עמוד דיוור">
    {MAIL_STYLES.map((s) => {
      const on = value === s.key;
      return <button key={s.key} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onPick(s.key)}
        className={cn("relative overflow-hidden rounded-xl border-2 text-right transition-colors", on ? "border-primary" : "border-border hover:border-primary/50")}>
        <div className="flex h-16 items-end gap-1 p-2" style={{ background: s.c.band }}>
          {[s.c.accent, s.c.surface, s.c.highlight].filter(Boolean).map((x) => <span key={x} className="h-4 w-4 rounded-full border border-white/30" style={{ background: x }} />)}
        </div>
        <div className="p-3">
          <p className="font-semibold text-sm">{s.name}</p>
          <p className="text-xs text-muted-foreground">{s.fits}</p>
        </div>
        {on && <span className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-4 w-4" /></span>}
      </button>;
    })}
  </div>;
}