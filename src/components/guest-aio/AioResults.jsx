import { useState } from "react";
import AioDayNotice from "@/components/guest-aio/AioDayNotice";
import AioResultCard from "@/components/guest-aio/AioResultCard";
import AioResultFilters from "@/components/guest-aio/AioResultFilters";

const Empty = ({ text }) => (text ? <p className="mt-6 rounded-2xl border border-border bg-card p-5 text-muted-foreground">{text}</p> : null);
const SORTS = {
  price: (a, b) => (a.price?.total ?? Infinity) - (b.price?.total ?? Infinity),
  capacity: (a, b) => (b.space.capacity ?? 0) - (a.space.capacity ?? 0),
};

export default function AioResults({ found, texts, currency, choice, onChoose, onQuoteDay }) {
  const [view, setView] = useState({ type: "", sort: "", freeOnly: true });
  if (!found.day.open) return <AioDayNotice byQuote={found.day.byQuote} texts={texts} onQuote={onQuoteDay} className="mt-6" />;

  const rows = found.nowOnly ? found.results.filter((r) => r.available === true) : found.results;
  if (!rows.length) return <Empty text={texts.resultsEmpty} />;

  const types = [...new Map(rows.map((r) => [r.space.type, { type: r.space.type, typeLabel: r.space.typeLabel }])).values()];
  const shown = rows.filter((r) => (!view.type || r.space.type === view.type) && (!view.freeOnly || r.available !== false));
  if (view.sort) shown.sort(SORTS[view.sort]);

  return (
    <section className="mt-6">
      {texts.resultsTitle && <h2 className="mb-4 text-xl font-bold">{texts.resultsTitle}</h2>}
      <AioResultFilters types={types} value={view} onChange={setView} showFreeOnly={!found.nowOnly} />
      <p className="mb-4 text-sm text-muted-foreground">המחיר הוא לכל הזמן שבחרתם, ללא מע״מ; המחיר כולל מע״מ מופיע בסוגריים.</p>
      {shown.length === 0
        ? <Empty text={texts.resultsFilteredEmpty} />
        : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((row) => (
              <AioResultCard key={row.space.spaceId} row={row} texts={texts} currency={currency}
                chosenStart={choice?.space?.spaceId === row.space.spaceId ? choice.start : undefined}
                onChoose={(kind, start, end) => onChoose({ kind, space: row.space, date: found.day.date, start, end })} />
            ))}
          </div>
        )}
    </section>
  );
}