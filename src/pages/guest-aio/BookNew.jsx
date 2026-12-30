import { useEffect, useRef, useState } from "react";
import MkShell from "@/components/guest-mk/MkShell";
import MkSearch, { dayInfo, hoursFor } from "@/components/guest-mk/MkSearch";
import MkResults from "@/components/guest-mk/MkResults";
import MkCheckout from "@/components/guest-mk/MkCheckout";
import MkQuote from "@/components/guest-mk/MkQuote";
import MkCatalog from "@/components/guest-mk/MkCatalog";
import { MkPackageTeaser, MkPackageBuy, PACKAGES_ENABLED } from "@/components/guest-mk/MkPackages";
import { workies, errorOf, useContent, useSpaces, todayIL, toMin, toTime, clock } from "@/lib/guestAio";

// The search starts empty: no date, no hours. The customer picks the date first, then the hours.
const BLANK = { date: "", start: "", end: "", att: 2, types: [] };

const Card = ({ children }) => <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start", maxWidth: "760px", margin: "24px auto 0" }}>{children}</div>;

// The guest booking for new customers, screen by screen as in the Workies client-portal mockup:
// search, results, the room and checkout, and a quote request. Payment happens on AIO's own payment page.
export default function BookNew() {
  const content = useContent();
  const catalog = useSpaces();
  const [q, setQ] = useState(null);
  // ?view=packages opens the package purchase directly, as from an office client who ran out of credits.
  const [screen, setScreen] = useState(() => (new URLSearchParams(window.location.search).get("view") === "packages" && PACKAGES_ENABLED ? "packages" : "search"));
  const [found, setFound] = useState(null);
  const [searched, setSearched] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);
  const [quote, setQuote] = useState(null);
  const [nowFree, setNowFree] = useState(null);
  const [pkgType, setPkgType] = useState(null);
  const latest = useRef(0);

  useEffect(() => {
    if (!catalog.data || q) return;
    setQ(BLANK);
    // What is free today from the coming full hour, for an hour. Shown under the search.
    const date = todayIL();
    const { starts } = hoursFor(dayInfo(date, catalog.data.weeklyHours || []), date);
    if (!dayInfo(date, catalog.data.weeklyHours || []).open || !starts.length) return;
    workies("search", { date, start: toTime(starts[0]), duration: 60, participants: 1 }).then((res) => {
      if (!res.ok) return;
      const rooms = (res.data.results || []).filter((r) => r.available === true && r.space.soldBy !== "day" && r.start)
        .slice(0, 4).map((r) => ({ ...r, start: clock(r.start), end: clock(r.end), date }));
      setNowFree({ title: `פנוי עכשיו · היום מ-${toTime(starts[0])}`, rooms });
    });
  }, [catalog.data, q]);

  const show = (s) => { setScreen(s); window.scrollTo({ top: 0 }); };
  const search = async () => {
    const id = ++latest.current;
    setLoading(true); setError(null);
    const res = await workies("search", {
      date: q.date, start: q.start, duration: toMin(q.end) - toMin(q.start), participants: Number(q.att) || 1,
      type: q.types.length === 1 ? q.types[0] : undefined,
    });
    if (id !== latest.current) return;
    setLoading(false);
    if (!res.ok) return setError(errorOf(res));
    setFound(res.data);
    setSearched({ ...q });
    show("results");
  };

  const failed = content.error || catalog.error;
  if (failed) {
    return (
      <MkShell>
        <Card>
          <p role="alert" style={{ color: "#9B2C20" }}>{failed.message}</p>
          <button type="button" className="btn btn-p" onClick={() => { content.refetch(); catalog.refetch(); }}>נסו שוב</button>
        </Card>
      </MkShell>
    );
  }
  if (!content.data || !catalog.data || !q) {
    return <MkShell><Card><p role="status">טוענים את החדרים והמשרדים…</p></Card></MkShell>;
  }

  const { texts, contact } = content.data;
  const currency = catalog.data.currency;
  const resultsStrip = (found?.results || []).filter((r) => r.space.bookingMode !== "quote" && r.available !== null)
    .map((r) => ({ ...r, space: { ...(catalog.data.spaces || []).find((s) => s.spaceId === r.space.spaceId), ...r.space } }));
  const catalogStrip = (catalog.data.spaces || []).filter((s) => s.bookingMode === "online").map((space) => ({ space, available: undefined }));
  const openRoom = (space, date, start, end, people, fromResults) => {
    setBooking({ chosen: { space, date, start: start || "", end: end || "", people }, strip: fromResults ? resultsStrip : catalogStrip, key: Date.now() });
    show("checkout");
  };
  const openQuote = (space, date, people, from) => {
    setQuote({ target: { space, date: date || q.date, people: people || q.att, hours: q.start && q.end ? `${q.start}–${q.end}` : "", type: q.types.length === 1 ? q.types[0] : "" }, from, key: Date.now() });
    show("quote");
  };
  const home = () => { setBooking(null); setQuote(null); show("search"); };

  return (
    <MkShell onHome={home} texts={texts} contact={contact}>
      {screen === "search" && (
        <>
          <MkSearch catalog={catalog.data} value={q} onChange={setQ} onSubmit={search} nowFree={nowFree}
            onOpenNow={(r) => openRoom(r.space, r.date, r.start, r.end, Math.min(Number(q.att) || 1, r.space.capacity || 80), false)} />
          {loading && <p role="status" style={{ textAlign: "center", marginTop: "16px", color: "#6B7280" }}>בודקים זמינות…</p>}
          {error && <p role="alert" style={{ maxWidth: "980px", margin: "16px auto 0", fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{error.message}</p>}
          <div style={{ maxWidth: "980px", margin: "24px auto 0" }}>
            <MkCatalog spaces={catalog.data.spaces || []} types={q.types} att={q.att} currency={currency} texts={texts}
              onOpen={(space) => openRoom(space, q.date || "", "", "", Math.min(Number(q.att) || 1, space.capacity || 80), false)}
              onQuote={(space) => openQuote(space, q.date, q.att, "search")} />
          </div>
          {PACKAGES_ENABLED && <div style={{ maxWidth: "980px", margin: "32px auto 0" }}>
            <MkPackageTeaser currency={currency} onBuy={(type) => { setPkgType(type); show("packages"); }} />
          </div>}
        </>
      )}
      {found && searched && (
        <div hidden={screen !== "results"}>
          <MkResults key={JSON.stringify(searched)} found={found} catalog={catalog.data} query={searched} texts={texts}
            onChangeSearch={() => show("search")}
            onBook={(r, start, end) => openRoom(r.space, searched.date, start, end, Number(searched.att) || 1, true)}
            onQuote={(space) => openQuote(space, searched.date, searched.att, "results")} />
        </div>
      )}
      {booking && (screen === "checkout" || (screen === "quote" && quote?.from === "checkout")) && (
        <div hidden={screen !== "checkout"}>
          <MkCheckout key={booking.key} chosen={booking.chosen} strip={booking.strip} searched={searched} texts={texts} contact={contact} currency={currency}
            onBack={() => show(found ? "results" : "search")}
            onQuote={(space, date, people) => openQuote(space, date, people, "checkout")} />
        </div>
      )}
      {screen === "packages" && PACKAGES_ENABLED && (
        <MkPackageBuy key={pkgType} type={pkgType} currency={currency} onBack={() => show("search")} />
      )}
      {screen === "quote" && quote && (
        <MkQuote key={quote.key} target={quote.target} types={catalog.data.types || []} onBack={() => show(quote.from || "search")} />
      )}
    </MkShell>
  );
}
