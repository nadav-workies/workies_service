import { Button } from "@/components/ui/button";
import SpaceCard from "@/components/guest-booking/SpaceCard";
import { niceDate } from "@/lib/guestBooking";

// Spaces whose availability could not be verified are left out of the results, and the page says so.
const Unverified = () => <p role="note" className="mt-3 rounded-xl bg-muted p-3 text-sm text-muted-foreground">חלק מהחללים לא מוצגים כי לא ניתן לאמת כרגע את הזמינות שלהם. נסו שוב בעוד כמה דקות.</p>;

export default function SearchResults({ results, when, onPick, onSuggest }) {
  if (results.spaces.length > 0) {
    return (
      <section className="mt-6">
        <h2 className="mb-4 text-xl font-bold">{results.spaces.length} חללים פנויים ב{niceDate(when.date)}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{results.spaces.map((s) => <SpaceCard key={s.id} space={s} onSelect={onPick} />)}</div>
        {results.unverified && <Unverified />}
      </section>
    );
  }
  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5">
      <h2 className="text-xl font-bold">אין חלל פנוי במועד הזה</h2>
      {results.unverified && <Unverified />}
      {results.suggestions.length > 0 ? (
        <>
          <p className="mt-1 text-muted-foreground">אלה המועדים הפנויים הקרובים:</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {results.suggestions.map((s) => (
              <Button key={s.date + s.start} variant="outline" className="h-auto rounded-xl py-2" onClick={() => onSuggest(s)}>
                <span className="text-right"><span className="block font-semibold">{niceDate(s.date)} · {s.start}</span><span className="block text-xs text-muted-foreground">{s.spaces.join(", ")}</span></span>
              </Button>
            ))}
          </div>
        </>
      ) : <p className="mt-1 text-muted-foreground">נסו תאריך אחר, משך קצר יותר או פחות משתתפים.</p>}
    </section>
  );
}