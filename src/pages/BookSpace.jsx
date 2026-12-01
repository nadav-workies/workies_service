import { useEffect, useState } from "react";
import { bookParams } from "@/lib/bookLink";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import BookShell from "@/components/guest-booking/BookShell";
import WhenStep from "@/components/guest-booking/WhenStep";
import SpaceCard from "@/components/guest-booking/SpaceCard";
import AddonsStep from "@/components/guest-booking/AddonsStep";
import SummaryCard from "@/components/guest-booking/SummaryCard";
import DetailsStep from "@/components/guest-booking/DetailsStep";
import { guestApi, niceDate } from "@/lib/guestBooking";

const STEPS = ["מתי", "חלל", "תוספות", "פרטים ותשלום"];
const TITLES = ["מתי נוח לך?", "מתי נוח לך?", "רוצה להוסיף משהו?", "פרטים ותשלום"];

export default function BookSpace() {
  const navigate = useNavigate();
  const [link] = useState(bookParams);
  const [when, setWhen] = useState(link.when);
  const [results, setResults] = useState(null);
  const [space, setSpace] = useState(null);
  const [picks, setPicks] = useState({});
  const [coupon, setCoupon] = useState("");
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const config = useQuery({ queryKey: ["guest-config"], queryFn: () => guestApi("config") });

  const addons = space?.addons || [];
  const payload = space && {
    space_id: space.id, ...when, people: Number(when.people), coupon,
    addons: addons.filter((a) => a.pricing === "included" || picks[a.id] > 0).map((a) => ({ id: a.id, qty: picks[a.id] || 1 })),
  };
  const quote = useQuery({ queryKey: ["guest-quote", payload], queryFn: () => guestApi("quote", payload), enabled: !!space, placeholderData: keepPreviousData });

  const search = async (w = when) => {
    setBusy(true); setError("");
    try {
      const res = await guestApi("search", { ...w, people: Number(w.people), space_id: link.spaceId });
      setResults(res);
      // A link to one space opens that space right away when it is free.
      if (link.spaceId && res.spaces.length === 1) pick(res.spaces[0]);
      else setStep(1);
    } catch (e) { setError(e.message); }
    setBusy(false);
  };
  useEffect(() => { if (link.when.date) search(); }, []);
  const linked = config.data?.spaces?.find((s) => s.id === link.spaceId);
  const changeWhen = (w) => { setWhen(w); setResults(null); setStep(0); };
  const pick = (s) => { setSpace(s); setPicks({}); setCoupon(""); setError(""); setStep(s.requires_quote ? 3 : 2); };
  const back = () => { setError(""); if (step === 3 && !space.requires_quote) setStep(2); else { setSpace(null); setStep(1); } };

  const submit = async (details) => {
    setBusy(true); setError("");
    try {
      const res = await guestApi(space.requires_quote ? "requestQuote" : "create", { ...payload, ...details, terms_accepted: true, utm: link.utm });
      // Payment always opens on the full page, also when the form is embedded in another site.
      if (res.payment_url) (link.embed ? window.top : window).location.href = res.payment_url;
      else navigate(`/book/${res.token}${link.embed ? "?embed=1" : ""}`);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  return (
    <BookShell steps={STEPS} current={step}>
      <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{step < 2 && linked ? `הזמנת ${linked.name}` : TITLES[step]}</h1>
      {step < 2 ? (
        <>
          <p className="mb-6 mt-2 text-muted-foreground">בוחרים מועד ומספר משתתפים, ורואים מיד אילו חללים פנויים.</p>
          <WhenStep value={when} onChange={changeWhen} onSubmit={() => search()} loading={busy} />
          {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {results && (
            <section className="mt-8">
              {results.spaces.length > 0 ? (
                <>
                  <h2 className="mb-4 text-xl font-bold">{results.spaces.length} חללים פנויים ב{niceDate(when.date)}</h2>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{results.spaces.map((s) => <SpaceCard key={s.id} space={s} onSelect={pick} />)}</div>
                </>
              ) : (
                <div className="rounded-2xl border border-border bg-card p-6">
                  <h2 className="text-xl font-bold">אין חלל פנוי במועד הזה</h2>
                  {results.suggestions.length > 0 ? (
                    <>
                      <p className="mt-1 text-muted-foreground">אלה המועדים הפנויים הקרובים:</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {results.suggestions.map((s) => (
                          <Button key={s.date + s.start} variant="outline" className="h-auto rounded-xl py-2" onClick={() => { const w = { ...when, date: s.date, start: s.start }; setWhen(w); search(w); }}>
                            <span className="text-right"><span className="block font-semibold">{niceDate(s.date)} · {s.start}</span><span className="block text-xs text-muted-foreground">{s.spaces.join(", ")}</span></span>
                          </Button>
                        ))}
                      </div>
                    </>
                  ) : <p className="mt-1 text-muted-foreground">נסו תאריך אחר, משך קצר יותר או פחות משתתפים.</p>}
                </div>
              )}
            </section>
          )}
        </>
      ) : (
        <>
          <button type="button" onClick={back} className="mb-6 mt-2 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" />חזרה</button>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {step === 2 ? (
              <div className="space-y-5">
                <AddonsStep addons={addons} picks={picks} onChange={setPicks} />
                <Button className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-10" onClick={() => setStep(3)}>המשך לפרטים</Button>
              </div>
            ) : (
              <DetailsStep terms={config.data?.terms} quoteOnly={space.requires_quote} busy={busy} error={error || (quote.error?.message ?? "")}
                coupon={coupon} onCoupon={setCoupon} couponInvalid={!!quote.data?.coupon_invalid} onSubmit={submit} />
            )}
            <SummaryCard title={space.name} date={when.date} start={quote.data?.start} end={quote.data?.end} people={when.people} data={quote.data} quoteOnly={space.requires_quote} />
          </div>
        </>
      )}
    </BookShell>
  );
}