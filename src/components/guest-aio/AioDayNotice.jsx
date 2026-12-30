import { Button } from "@/components/ui/button";

// A day with no online booking: either a custom quote, or simply closed.
export default function AioDayNotice({ byQuote, texts, onQuote, className }) {
  const text = byQuote ? texts.closedDayDivert : texts.closedDay;
  if (!text && !byQuote) return null;
  return (
    <div role="note" className={`rounded-2xl border border-border bg-accent p-4 text-accent-foreground ${className || ""}`}>
      {text && <p className="text-sm font-medium">{text}</p>}
      {byQuote && <Button type="button" onClick={onQuote} className="mt-3 h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-8">בקשת הצעת מחיר</Button>}
    </div>
  );
}