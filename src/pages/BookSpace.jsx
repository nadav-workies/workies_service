import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { bookParams } from "@/lib/bookLink";
import BookShell from "@/components/guest-booking/BookShell";
import WhenStep from "@/components/guest-booking/WhenStep";
import SearchSummary from "@/components/guest-booking/SearchSummary";
import SearchResults from "@/components/guest-booking/SearchResults";
import SpaceGallery from "@/components/guest-booking/SpaceGallery";
import SpaceView from "@/components/guest-booking/SpaceView";
import AddonsStep from "@/components/guest-booking/AddonsStep";
import SummaryCard from "@/components/guest-booking/SummaryCard";
import DetailsStep from "@/components/guest-booking/DetailsStep";
import { guestApi } from "@/lib/guestBooking";

const STEPS = ["מתי", "חלל", "תוספות", "פרטים ותשלום"];

export default function BookSpace() {
  const navigate = useNavigate();
  const [link] = useState(bookParams);
  const [when, setWhen] = useState(link.when);
  const [results, setResults] = useState(null);
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [space, setSpace] = useState(null);
  const [picks, setPicks] = useState({});
  const [coupon, setCoupon] = useState("");
  const [stage, setStage] = useState("search");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const started = useRef(false);
  const config = useQuery({ queryKey: ["guest-config"], queryFn: () => guestApi("config") });
  const spaces = config.data?.spaces || [];

  const addons = space?.addons || [];
  const payload = space && {
    space_id: space.id, ...when, people: Number(when.people), coupon,
    addons: addons.filter((a) => a.pricing === "included" || picks[a.id] > 0).map((a) => ({ id: a.id, qty: picks[a.id] || 1 })),
  };
  const quote = useQuery({ queryKey: ["guest-quote", payload], queryFn: () => guestApi("quote", payload), enabled: !!space, placeholderData: keepPreviousData });

  const go = (s) => { setStage(s); setError(""); window.scrollTo({ top: 0 }); };
  const open = (s, w = when) => { setWhen(w); setViewing(s); go("space"); };
  const search = async (w = when) => {
    setBusy(true); setError("");
    try { setResults(await guestApi("search", { ...w, people: Number(w.people) })); setEditing(false); }
    catch (e) { setError(e.message); }
    setBusy(false);
  };
  // A link to one space opens it directly; a link with a date runs the search.
  useEffect(() => {
    if (!config.data || started.current) return;
    started.current = true;
    const linked = config.data.spaces.find((s) => s.id === link.spaceId);
    if (linked) open(linked);
    else if (link.when.date) search();
  }, [config.data]);

  const hasAddons = (s) => s.addons.length > 0 && !s.requires_quote;
  const proceed = (w) => { setWhen(w); setSpace(viewing); setPicks({}); setCoupon(""); go(hasAddons(viewing) ? "addons" : "details"); };
  const back = () => go(stage === "details" && hasAddons(space) ? "addons" : "space");

  const submit = async (details) => {
    setBusy(true); setError("");
    try {
      const res = await guestApi(space.requires_quote ? "requestQuote" : "create", { ...payload, ...details, terms_accepted: true, utm: link.utm });
      // Payment always opens on the full page, also when the form is embedded in another site.
      if (res.payment_url) (link.embed ? window.top : window).location.href = res.payment_url;
      else navigate(`/book/${res.token}${link.embed ? "?embed=1" : ""}`);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  const current = { search: results ? 1 : 0, space: 1, addons: 2, details: 3 }[stage];
  if (config.isLoading) return <BookShell><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></BookShell>;

  return (
    <BookShell steps={STEPS} current={current}>
      {stage === "search" && (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-4xl">מתי נוח לך?</h1>
          <p className="mb-4 mt-1 text-sm text-muted-foreground md:text-base">בוחרים מועד ורואים מה פנוי, או מדפדפים בחללים.</p>
          {results && !editing ? <SearchSummary when={when} onEdit={() => setEditing(true)} /> : <WhenStep value={when} onChange={setWhen} onSubmit={() => search()} loading={busy} />}
          {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {results
            ? <SearchResults results={results} when={when} onPick={(s) => open(s)} onSuggest={(s) => { const w = { ...when, date: s.date, start: s.start }; setWhen(w); search(w); }} />
            : <SpaceGallery spaces={spaces} onOpen={(s) => open(s)} />}
        </>
      )}
      {stage === "space" && (
        <SpaceView key={viewing.id} space={viewing} spaces={spaces} config={config.data} when={when}
          onSwitch={(s, w) => open(s, w)} onBack={() => go("search")} onContinue={proceed} />
      )}
      {(stage === "addons" || stage === "details") && (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-4xl">{stage === "addons" ? "רוצה להוסיף משהו?" : "פרטים ותשלום"}</h1>
          <button type="button" onClick={back} className="mb-5 mt-2 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" />חזרה</button>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {stage === "addons" ? (
              <div className="min-w-0 space-y-5">
                <AddonsStep addons={addons} picks={picks} onChange={setPicks} />
                <Button className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-10" onClick={() => go("details")}>המשך לפרטים</Button>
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