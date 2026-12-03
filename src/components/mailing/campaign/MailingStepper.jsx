import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { STEPS } from "@/lib/mailingFlow";

export default function MailingStepper({ step, onGo, locked }) {
  return <ol className="grid grid-cols-3 gap-2" aria-label="שלבי הדיוור">
    {STEPS.map((s) => {
      const done = s.n < step, active = s.n === step;
      return <li key={s.n}>
        <button type="button" disabled={locked || s.n > step} onClick={() => onGo(s.n)}
          className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-right transition-colors",
            active ? "border-primary bg-primary/10" : "bg-card", s.n <= step && !locked && !active && "hover:bg-muted")}>
          <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold",
            done ? "bg-emerald-500 text-white" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            {done ? <Check className="h-4 w-4" /> : s.n}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{s.label}</span>
            <span className="block truncate text-xs text-muted-foreground">{s.hint}</span>
          </span>
        </button>
      </li>;
    })}
  </ol>;
}