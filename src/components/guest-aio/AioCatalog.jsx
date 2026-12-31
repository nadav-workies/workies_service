import { ImageIcon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/guestAio";

const PER = { hour: "לשעה", day: "ליום" };

// Every space, as soon as the page opens, before any date or hours are chosen. No availability call is made here.
// Opening a space shows its own calendar.
export default function AioCatalog({ spaces, types = [], type, onType, people, texts, currency, onOpen, onQuote }) {
  const want = Number(people) || 0;
  const shown = spaces.filter((s) => (!type || s.type === type) && (!want || !s.capacity || s.capacity >= want));
  const chips = types.filter((t) => spaces.some((s) => s.type === t.type));
  return (
    <section className="mt-6">
      <h2 className="mb-1 text-xl font-bold">כל החדרים והמשרדים</h2>
      {chips.length > 1 && onType && (
        <div className="-mx-5 my-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ type: "", typeLabel: "הכל" }, ...chips].map((t) => (
            <button key={t.type} type="button" aria-pressed={(type || "") === t.type} onClick={() => onType(t.type)}
              className={`h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${(type || "") === t.type ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-muted"}`}>
              {t.typeLabel}
            </button>
          ))}
        </div>
      )}
      <p className="mb-4 text-sm text-muted-foreground">בחרו תאריך ושעות כדי לראות רק את מה שפנוי, או היכנסו לחדר כדי לראות את היומן שלו. המחירים אינם כוללים מע״מ; המחיר כולל מע״מ מופיע בסוגריים.</p>
      {!shown.length && <p className="rounded-2xl border border-border bg-card p-5 text-muted-foreground">{texts.resultsFilteredEmpty || texts.resultsEmpty}</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((s) => (
          <article key={s.spaceId} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <button type="button" onClick={() => (s.bookingMode === "quote" ? onQuote(s) : onOpen(s))} className="aspect-[16/10] overflow-hidden bg-muted" aria-label={s.name}>
              {s.images?.[0]
                ? <img src={s.images[0]} alt={s.name} loading="lazy" className="h-full w-full object-cover" />
                : <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground"><ImageIcon className="h-8 w-8" /><span className="text-sm font-semibold">{s.name}</span></div>}
            </button>
            <div className="flex flex-1 flex-col gap-3 p-5">
              <div>
                <p className="text-xs font-medium text-muted-foreground">{s.typeLabel}</p>
                <h3 className="text-lg font-bold leading-snug">{s.name}</h3>
                {s.subtitle && <p className="text-sm text-muted-foreground">{s.subtitle}</p>}
              </div>
              {s.capacity ? <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-4 w-4" />עד {s.capacity} אנשים</p> : null}
              <div className="mt-auto space-y-3">
                {s.bookingMode !== "quote" && s.price
                  ? <p><span className="text-lg font-bold">{money(s.price.beforeVat, currency)}</span> <span className="text-sm">{PER[s.price.per] || ""}</span> <span className="text-xs text-muted-foreground">({money(s.price.total, currency)} כולל מע״מ)</span></p>
                  : s.bookingMode === "quote" && texts.quoteOnlyPricing ? <p className="text-sm text-muted-foreground">{texts.quoteOnlyPricing}</p> : null}
                {s.bookingMode === "quote"
                  ? <Button variant="outline" onClick={() => onQuote(s)} className="h-12 w-full rounded-xl text-base font-semibold">בקשת הצעת מחיר</Button>
                  : <Button onClick={() => onOpen(s)} className="h-12 w-full rounded-xl text-base font-semibold">לבחירת מועד</Button>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
