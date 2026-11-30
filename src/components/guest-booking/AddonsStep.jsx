import { Check, Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { money } from "@/lib/guestBooking";

const COUNTED = ["quantity", "per_person"];

export default function AddonsStep({ addons, picks, onChange }) {
  const set = (id, qty) => onChange({ ...picks, [id]: Math.max(0, qty) });
  if (!addons.length) return <p className="rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">אין תוספות לחלל הזה. אפשר להמשיך.</p>;
  return (
    <ul className="space-y-3">
      {addons.map((a) => {
        const qty = picks[a.id] || 0;
        const included = a.pricing === "included";
        const on = included || qty > 0;
        return (
          <li key={a.id} className={cn("flex items-center gap-4 rounded-2xl border bg-card p-4 transition", on ? "border-primary shadow-sm" : "border-border")}>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{a.name}</p>
              <p className="text-sm text-muted-foreground">
                {included ? "כלול בהזמנה" : `${money(a.price)} + מע״מ${a.pricing === "per_person" ? " לאדם" : a.pricing === "quantity" ? " ליחידה" : ""}`}
              </p>
            </div>
            {included ? (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-4 w-4" /></span>
            ) : COUNTED.includes(a.pricing) ? (
              <div className="flex items-center gap-1 rounded-xl border border-input">
                <button type="button" aria-label="פחות" className="flex h-11 w-11 items-center justify-center disabled:opacity-30" disabled={!qty} onClick={() => set(a.id, qty - 1)}><Minus className="h-4 w-4" /></button>
                <span className="w-7 text-center font-semibold tabular-nums">{qty}</span>
                <button type="button" aria-label="עוד" className="flex h-11 w-11 items-center justify-center" onClick={() => set(a.id, qty + 1)}><Plus className="h-4 w-4" /></button>
              </div>
            ) : (
              <button type="button" role="checkbox" aria-checked={on} aria-label={a.name} onClick={() => set(a.id, on ? 0 : 1)}
                className={cn("flex h-9 w-9 items-center justify-center rounded-full border-2 transition", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                {on && <Check className="h-4 w-4" />}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}