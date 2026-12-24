import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioShell from "@/components/guest-aio/AioShell";
import AioHero from "@/components/guest-aio/AioHero";
import AioSearchForm from "@/components/guest-aio/AioSearchForm";
import AioSearchSummary from "@/components/guest-aio/AioSearchSummary";
import AioResults from "@/components/guest-aio/AioResults";
import AioChoiceBar from "@/components/guest-aio/AioChoiceBar";
import AioBookingFlow from "@/components/guest-aio/AioBookingFlow";
import { workies, errorOf, useContent, useSpaces, defaultWhen, todayIL, nextHalfHour, toMin, toTime, clock } from "@/lib/guestAio";

const FIELDS = ["date", "start", "duration", "participants", "type"];

export default function BookNew() {
  const content = useContent();
  const catalog = useSpaces();
  const [when, setWhen] = useState(null);
  const [found, setFound] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [choice, setChoice] = useState(null);
  const [booking, setBooking] = useState(null);
  const weekly = catalog.data?.weeklyHours;

  useEffect(() => { if (weekly && !when) setWhen(defaultWhen(weekly)); }, [weekly, when]);

  const run = async (mode, shown, params) => {
    setBusy(mode); setError(null);
    const res = await workies("search", params);
    setBusy(null);
    if (!res.ok) return setError(mode === "now" ? { ...errorOf(res), field: null } : errorOf(res));
    setFound({ ...res.data, nowOnly: mode === "now", when: shown });
    setEditing(false); setChoice(null);
  };
  const search = () => run("search", when, {
    date: when.date, start: when.start, duration: toMin(when.end) - toMin(when.start), participants: Number(when.people), type: when.type || undefined,
  });
  // Today, from the coming half hour, for one hour. Only free spaces are shown.
  const now = () => {
    const date = todayIL();
    const start = nextHalfHour();
    run("now", { date, start: toTime(start), end: toTime(start + 60), people: when.people },
      { date, start: toTime(start), duration: 60, participants: Number(when.people) || 1 });
  };

  const failed = content.error || catalog.error;
  if (failed) {
    return (
      <AioShell>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p role="alert" className="text-destructive">{failed.message}</p>
          <Button className="mt-4 h-12 rounded-xl px-8 text-base font-semibold" onClick={() => { content.refetch(); catalog.refetch(); }}>נסו שוב</Button>
        </div>
      </AioShell>
    );
  }
  if (!content.data || !catalog.data || !when) {
    return <AioShell><div className="flex flex-col items-center gap-3 py-20 text-muted-foreground"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p>טוענים את החללים…</p></div></AioShell>;
  }

  const { texts, contact } = content.data;
  // "Book" opens the space page with the time and people already chosen. A quote request is kept in the bar for now.
  const choose = (c) => {
    if (c.kind !== "book") return setChoice(c);
    setChoice(null);
    setBooking({ space: c.space, date: c.date, start: clock(c.start), end: clock(c.end), people: Number(found.when.people) || 1 });
    window.scrollTo({ top: 0 });
  };
  if (booking) {
    return (
      <AioShell contact={contact}>
        <AioBookingFlow key={booking.space.spaceId} chosen={booking} texts={texts} currency={catalog.data.currency}
          onBack={() => { setBooking(null); setChoice(null); }}
          onQuote={(date) => setChoice({ kind: "quote", space: booking.space, date, start: null, end: null })} />
        {choice && <AioChoiceBar choice={choice} onClear={() => setChoice(null)} />}
      </AioShell>
    );
  }
  return (
    <AioShell contact={contact}>
      <AioHero texts={texts} />
      {found && !editing
        ? <AioSearchSummary when={found.when} onEdit={() => setEditing(true)} />
        : <AioSearchForm value={when} onChange={setWhen} weekly={weekly} types={catalog.data.types} texts={texts} busy={busy} error={error}
            onSearch={search} onNow={now} onQuote={() => setChoice({ kind: "quote", space: null, date: when.date, start: null, end: null })} />}
      {error && !FIELDS.includes(error.field) && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error.message}</p>}
      {found && <AioResults found={found} texts={texts} currency={catalog.data.currency} choice={choice} onChoose={choose}
        onQuoteDay={() => setChoice({ kind: "quote", space: null, date: found.day.date, start: null, end: null })} />}
      {choice && <AioChoiceBar choice={choice} onClear={() => setChoice(null)} />}
    </AioShell>
  );
}