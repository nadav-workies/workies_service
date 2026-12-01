import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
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
import BookAuth from "@/components/guest-booking/BookAuth";
import MfaFlow from "@/components/MfaFlow";
import { MfaScreen } from "@/components/MfaParts";
import { guestApi, useAccount, takeDraft } from "@/lib/guestBooking";

const STEPS = ["מתי", "חלל", "תוספות", "פרטים ותשלום"];
const TITLES = { addons: "רוצה להוסיף משהו?", auth: "כמעט סיימנו", details: "פרטים ותשלום" };

export default function BookSpace() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [link] = useState(bookParams);
  const [when, setWhen] = useState(link.when);
  const [results, setResults] = useState(null);
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [space, setSpace] = useState(null);
  const [picks, setPicks] = useState({});
  const [coupon, setCoupon] = useState("");
  const [profile, setProfile] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [stage, setStage] = useState("search");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const started = useRef(false);
  const config = useQuery({ queryKey: ["guest-config"], queryFn: () => guestApi("config") });
  const account = useAccount();
  const authed = !!account.data?.authed;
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
  // Coming back from sign-in continues the saved choice. Otherwise a link to one space opens it, and a link with a date runs the search.
  useEffect(() => {
    if (!config.data || !account.data || started.current) return;
    started.current = true;
    const draft = takeDraft();
    const saved = draft && config.data.spaces.find((s) => s.id === draft.spaceId);
    if (saved) {
      setWhen(draft.when); setViewing(saved); setSpace(saved); setPicks(draft.picks || {}); setCoupon(draft.coupon || ""); setProfile(draft.profile || null);
      go(account.data.authed ? "details" : "auth");
      if (account.data.authed) guestApi("account", { join: true }).then((a) => qc.setQueryData(["guest-account"], a)).catch(() => {});
      return;
    }
    const linked = config.data.spaces.find((s) => s.id === link.spaceId);
    if (linked) open(linked);
    else if (link.when.date) search();
  }, [config.data, account.data]);

  const hasAddons = (s) => s.addons.length > 0 && !s.requires_quote;
  const finish = authed ? "details" : "auth";
  const proceed = (w) => { setWhen(w); setSpace(viewing); setPicks({}); setCoupon(""); go(hasAddons(viewing) ? "addons" : finish); };
  const back = () => go(stage !== "addons" && hasAddons(space) ? "addons" : "space");

  const submit = async (details) => {
    if (account.data?.preview) return setError("במצב צפייה כלקוח מזדמן ההזמנה לא נשמרת.");
    setBusy(true); setError("");
    try {
      const res = await guestApi(space.requires_quote ? "requestQuote" : "create", { ...payload, ...details, terms_accepted: true, utm: link.utm });
      // Payment always opens on the full page, also when the form is embedded in another site.
      if (res.payment_url) (link.embed ? window.top : window).location.href = res.payment_url;
      else navigate(`/book/${res.token}${link.embed ? "?embed=1" : ""}`);
    } catch (e) { setError(e.message); setBusy(false); }
  };

  if (challenge) return <MfaScreen><MfaFlow challenge={challenge} returnTo={window.location.pathname + window.location.search} /></MfaScreen>;
  if (config.isLoading || account.isLoading) return <BookShell><div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></BookShell>;
  const current = { search: results ? 1 : 0, space: 1, addons: 2, auth: 3, details: 3 }[stage];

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
      {TITLES[stage] && (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight md:text-4xl">{TITLES[stage]}</h1>
          {stage === "auth" && <p className="mt-1 text-sm text-muted-foreground md:text-base">נכנסים כדי להשלים את ההזמנה.</p>}
          <button type="button" onClick={back} className="mb-5 mt-2 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" />חזרה</button>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {stage === "addons" && (
              <div className="min-w-0 space-y-5">
                <AddonsStep addons={addons} picks={picks} onChange={setPicks} />
                <Button className="h-12 w-full rounded-xl text-base font-semibold sm:w-auto sm:px-10" onClick={() => go(finish)}>המשך לפרטים</Button>
              </div>
            )}
            {stage === "auth" && <BookAuth draft={{ spaceId: space.id, when, picks, coupon }} embed={link.embed} onMfa={setChallenge} />}
            {stage === "details" && (
              <DetailsStep terms={config.data?.terms} quoteOnly={space.requires_quote} busy={busy} error={error || (quote.error?.message ?? "")}
                initial={{ ...account.data.profile, ...profile, email: account.data.email }}
                coupon={coupon} onCoupon={setCoupon} couponInvalid={!!quote.data?.coupon_invalid} onSubmit={submit} />
            )}
            <SummaryCard title={space.name} photo={space.photo_url} date={when.date} start={quote.data?.start} end={quote.data?.end} people={when.people} data={quote.data} quoteOnly={space.requires_quote} />
          </div>
        </>
      )}
    </BookShell>
  );
}