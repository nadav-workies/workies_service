import { Check, ImageIcon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioTimeRange from "@/components/guest-aio/AioTimeRange";
import { clock, money } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

// One search result, in one of three states: free, taken, or by quote.
export default function AioResultCard({ row, texts, currency, chosenStart, onChoose }) {
  const { space, available } = row;
  const picked = (start) => chosenStart !== undefined && chosenStart === start;
  const main = picked(row.start);
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="aspect-[16/10] overflow-hidden bg-muted">
        {space.images?.[0]
          ? <img src={space.images[0]} alt={space.name} loading="lazy" className="h-full w-full object-cover" />
          : <div className="flex h-full items-center justify-center text-muted-foreground"><ImageIcon className="h-8 w-8" /></div>}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{space.typeLabel}</p>
          <h3 className="text-lg font-bold leading-snug">{space.name}</h3>
          {space.subtitle && <p className="text-sm text-muted-foreground">{space.subtitle}</p>}
        </div>
        {space.capacity ? <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><Users className="h-4 w-4" />עד {space.capacity}</p> : null}

        {available === true && (
          <div className="mt-auto space-y-3">
            <div className="flex items-end justify-between gap-3">
              {row.start && <p className="text-sm">{space.soldBy === "day" && "יום מלא · "}<AioTimeRange start={clock(row.start)} end={clock(row.end)} /></p>}
              {row.price && <p className="text-left"><span className="block text-lg font-bold">{money(row.price.beforeVat ?? row.price.total, currency)}</span>{row.price.beforeVat != null && <span className="block text-xs text-muted-foreground">({money(row.price.total, currency)} כולל מע״מ)</span>}</p>}
            </div>
            <Button onClick={() => onChoose("book", row.start, row.end)} variant={main ? "secondary" : "default"} className="h-12 w-full rounded-xl text-base font-semibold">
              {main ? <><Check />נבחר</> : "הזמנה"}
            </Button>
          </div>
        )}

        {available === false && (
          <div className="mt-auto space-y-3">
            {row.reason && <p className="rounded-xl bg-muted p-3 text-sm">{row.reason}</p>}
            {row.alternatives?.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold">פנוי באותו יום</p>
                <div className="flex flex-wrap gap-2">
                  {row.alternatives.map((a) => (
                    <button key={a.start} type="button" onClick={() => onChoose("book", a.start, a.end)} aria-pressed={picked(a.start)}
                      className={cn("h-11 rounded-xl border px-3 text-sm font-semibold transition", picked(a.start) ? "border-primary bg-primary text-primary-foreground" : "border-input hover:bg-accent")}>
                      <AioTimeRange start={clock(a.start)} end={clock(a.end)} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {available === null && (
          <div className="mt-auto space-y-3">
            {texts.quoteOnlyPricing && <p className="text-sm text-muted-foreground">{texts.quoteOnlyPricing}</p>}
            <Button onClick={() => onChoose("quote", null, null)} variant={picked(null) ? "secondary" : "outline"} className="h-12 w-full rounded-xl text-base font-semibold">
              {picked(null) ? <><Check />נבחר</> : "בקשת הצעת מחיר"}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}