import { Check, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/guestAio";

const step = "flex h-11 w-11 items-center justify-center rounded-xl border border-input bg-card hover:bg-accent disabled:opacity-40";

// The space's add-ons. Every change asks the server for the price again.
export default function AioAddons({ addons, picks, onChange, currency }) {
  const set = (id, quantity) => onChange({ ...picks, [id]: Math.max(0, quantity) });
  return (
    <ul className="space-y-3">
      {addons.map((a) => {
        const q = picks[a.addonId] || 0;
        return (
          <li key={a.addonId} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{a.name}</p>
              {a.description && <p className="text-sm text-muted-foreground">{a.description}</p>}
              {a.price && <p className="mt-1 text-sm font-semibold"><span dir="ltr">{money(a.price.total, currency)}</span> כולל מע״מ</p>}
            </div>
            {a.allowQuantity ? (
              <div className="flex shrink-0 items-center gap-2">
                <button type="button" aria-label="פחות" disabled={!q} onClick={() => set(a.addonId, q - 1)} className={step}><Minus className="h-4 w-4" /></button>
                <span className="w-6 text-center font-semibold tabular-nums">{q}</span>
                <button type="button" aria-label="עוד" onClick={() => set(a.addonId, q + 1)} className={step}><Plus className="h-4 w-4" /></button>
              </div>
            ) : (
              <Button type="button" variant={q ? "secondary" : "outline"} onClick={() => set(a.addonId, q ? 0 : 1)} className="h-11 shrink-0 rounded-xl font-semibold">
                {q ? <><Check />נבחר</> : "הוספה"}
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}