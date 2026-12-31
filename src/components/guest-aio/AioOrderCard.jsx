import { Loader2 } from "lucide-react";
import AioTimeRange from "@/components/guest-aio/AioTimeRange";
import { money, showDate } from "@/lib/guestAio";
import { cn } from "@/lib/utils";

const Row = ({ label, amount, currency }) => (
  <div className="flex justify-between gap-3"><span className="min-w-0">{label}</span><span dir="ltr" className="shrink-0 tabular-nums">{money(amount, currency)}</span></div>
);

// "Your booking": what was chosen and the price the server calculated. `full` adds the lines and the VAT.
export default function AioOrderCard({ space, sel, people, price, ready, texts, currency, full, className, children }) {
  const data = ready ? price.data : null;
  const p = data?.price;
  const estimate = data?.payOnline === false;
  return (
    <aside className={cn("h-fit space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm lg:sticky lg:top-6", className)}>
      <h2 className="text-lg font-bold">ההזמנה שלך</h2>
      <div className="space-y-1 text-sm">
        <p className="font-semibold">{space.name}</p>
        {sel.date && (
          <p className="text-muted-foreground">
            {showDate(sel.date)}{space.soldBy === "day" ? " · יום מלא" : sel.start && <> · <AioTimeRange start={sel.start} end={sel.end} /></>}
          </p>
        )}
        {Number(people) > 0 && <p className="text-muted-foreground">{people} משתתפים</p>}
      </div>
      {!ready && <p className="text-sm text-muted-foreground">בחרו מועד ומספר משתתפים כדי לראות מחיר</p>}
      {ready && price.isLoading && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
      {ready && price.error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{price.error.message}</p>}
      {data && !data.available && data.reason && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{data.reason}</p>}
      {data?.available && p && (
        <div className={cn("space-y-2 border-t border-border pt-4 text-sm transition-opacity", price.isFetching && "opacity-60")}>
          {full && p.lines.map((l, i) => <Row key={i} label={l.label} amount={l.amount} currency={currency} />)}
          {!full && p.beforeVat != null && (
            <div className="flex justify-between gap-3 text-base font-bold">
              <span>מחיר לפני מע״מ</span>
              <span dir="ltr" className="tabular-nums">{money(p.beforeVat, currency)}</span>
            </div>
          )}
          {full && <Row label={`מע״מ ${Math.round(p.vatRate * 100)}%`} amount={p.vat} currency={currency} />}
          <div className={cn("flex justify-between gap-3", full || p.beforeVat == null ? "text-base font-bold" : "text-sm text-muted-foreground")}>
            <span>{(estimate && texts.estimatedPriceLabel) || "סה״כ כולל מע״מ"}</span>
            <span dir="ltr" className="tabular-nums">{money(p.total, currency)}</span>
          </div>
          {estimate && texts.complexOrderNote && <p className="text-xs text-muted-foreground">{texts.complexOrderNote}</p>}
        </div>
      )}
      {children}
    </aside>
  );
}