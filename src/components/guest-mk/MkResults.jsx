import { useState } from "react";
import { clock } from "@/lib/guestAio";
import { short, durLabel, durOf, plusVat, unitPrice, bgOf, rng } from "@/components/guest-mk/mkUtil";

const BADGE = {
  avail: ["פנוי", "#E3F4EA", "#146C3B"],
  quote: ["הצעת מחיר", "#FFF4DC", "#7A5300"],
  busy: ["תפוס במועד הזה", "#ECECEA", "#3F444C"],
  cap: ["קטן מדי", "#ECECEA", "#3F444C"],
};
const RANK = { avail: 0, quote: 1, busy: 2, cap: 3 };
const CAPS = [["all", "הכול"], ["s", "עד 5"], ["m", "6–15"], ["l", "16 ומעלה"]];
const capOk = (c, k) => k === "all" || !c || (k === "s" && c <= 5) || (k === "m" && c >= 6 && c <= 15) || (k === "l" && c >= 16);
const box = { border: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "10px" };
const legend = { font: "600 14px 'Heebo', sans-serif", color: "#040308", marginBottom: "8px" };
const opt = { display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", cursor: "pointer", minHeight: "28px" };
const tick = { width: "18px", height: "18px", accentColor: "#0F1B2D" };

// Screen 2 of the mockup: filters on the side, a grid of rooms, each free, taken, too small, or by quote.
export default function MkResults({ found, catalog, query, texts, onChangeSearch, onBook, onQuote }) {
  const [typeF, setTypeF] = useState(query.types);
  const [capF, setCapF] = useState("all");
  const [onlyAvail, setOnlyAvail] = useState(false);
  const [sort, setSort] = useState("rec");
  const byId = Object.fromEntries((catalog.spaces || []).map((s) => [s.spaceId, s]));
  const att = Number(query.att) || 1;
  const rows = (found.results || []).map((r) => {
    const space = { ...byId[r.space.spaceId], ...r.space, amenities: r.space.amenities || byId[r.space.spaceId]?.amenities || [], images: r.space.images?.length ? r.space.images : byId[r.space.spaceId]?.images || [] };
    const st = r.available === true ? "avail" : r.available === null ? "quote" : space.capacity && space.capacity < att ? "cap" : "busy";
    return { ...r, space, st };
  });
  const types = (catalog.types || []).filter((t) => rows.some((r) => r.space.type === t.type));
  let list = rows.filter((r) => (!typeF.length || typeF.includes(r.space.type)) && capOk(r.space.capacity, capF) && (!onlyAvail || r.st === "avail"));
  list = [...list].sort(sort === "price" ? (a, b) => (a.price?.beforeVat ?? Infinity) - (b.price?.beforeVat ?? Infinity)
    : sort === "cap" ? (a, b) => (a.space.capacity ?? 0) - (b.space.capacity ?? 0)
      : (a, b) => RANK[a.st] - RANK[b.st]);
  const free = rows.filter((r) => r.st === "avail").length;
  const day = found.day || {};
  const head = !day.open && day.byQuote ? "הזמנה בהצעת מחיר" : `${free} ${free === 1 ? "חדר פנוי" : "חדרים פנויים"}`;
  const title = `${head} · ${short(query.date)} · ${rng(query.start, query.end)} · ${att} משתתפים`;

  return (
    <section aria-labelledby="h-results" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="card" style={{ padding: "16px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 20px" }}>
        <h1 id="h-results" className="num" style={{ font: "600 20px 'Heebo', sans-serif", color: "#040308" }}>{title}</h1>
        <button type="button" className="btn btn-s" onClick={onChangeSearch} style={{ marginInlineStart: "auto", height: "40px" }}>שינוי חיפוש</button>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
        <aside aria-label="סינון תוצאות" className="card" style={{ flex: "1 1 220px", maxWidth: "280px", padding: "20px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {types.length > 0 && (
            <fieldset style={box}>
              <legend style={legend}>סוג חדר</legend>
              {types.map((t) => {
                const on = typeF.includes(t.type);
                return <label key={t.type} style={opt}><input type="checkbox" checked={on} onChange={() => setTypeF(on ? typeF.filter((x) => x !== t.type) : [...typeF, t.type])} style={tick} /> {t.typeLabel}</label>;
              })}
            </fieldset>
          )}
          <fieldset style={box}>
            <legend style={legend}>קיבולת</legend>
            {CAPS.map(([k, l]) => <label key={k} style={opt}><input type="radio" name="cap" checked={capF === k} onChange={() => setCapF(k)} style={tick} /> {l}</label>)}
          </fieldset>
          <label style={{ ...opt, borderTop: "1px solid #E6E6E1", paddingTop: "16px" }}><input type="checkbox" checked={onlyAvail} onChange={() => setOnlyAvail(!onlyAvail)} style={tick} /> הצג רק פנויים</label>
        </aside>
        <div style={{ flex: "999 1 560px", minWidth: 0, display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>מיון
              <select className="inp" style={{ width: "auto", height: "40px" }} value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="rec">מומלץ</option>
                <option value="price">מחיר מהנמוך</option>
                <option value="cap">קיבולת</option>
              </select>
            </label>
          </div>
          {!list.length && (
            <div className="card" style={{ padding: "32px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
              <h2 style={{ font: "600 20px 'Heebo', sans-serif", color: "#040308" }}>אין חדר פנוי במועד הזה</h2>
              <p style={{ fontSize: "15px" }}>נסו מועד קרוב, הסירו סינון, או שלחו בקשת הצעת מחיר ונחזור אליכם.</p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="btn btn-s" onClick={() => { setTypeF([]); setCapF("all"); setOnlyAvail(false); }}>ניקוי סינון</button>
                <button type="button" className="btn btn-p" onClick={() => onQuote(null)}>בקשת הצעת מחיר ‹</button>
              </div>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px" }}>
            {list.map((r) => <Card key={r.space.spaceId} r={r} texts={texts} currency={catalog.currency} onBook={onBook} onQuote={onQuote} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function Card({ r, texts, currency, onBook, onQuote }) {
  const { space, st } = r;
  const b = BADGE[st];
  const amen = (space.amenities || []).map((a) => a.name);
  const top = amen.slice(0, 4);
  const start = r.start ? clock(r.start) : null;
  const end = r.end ? clock(r.end) : null;
  const sub = space.soldBy === "day" ? "ליום שלם" : start ? `ל${durLabel(durOf(start, end))} · ${rng(start, end)}` : "";
  const book = () => onBook(r, start, end);
  return (
    <article className="card" aria-label={space.name} style={{ overflow: "hidden", display: "flex", flexDirection: "column", opacity: st === "cap" ? 0.75 : 1 }}>
      <div style={{ position: "relative", aspectRatio: "4 / 3", background: space.images?.[0] ? `center / cover no-repeat url("${space.images[0]}")` : bgOf(space.spaceId), display: "flex", alignItems: "center", justifyContent: "center" }}>
        {!space.images?.[0] && <span aria-hidden="true" style={{ font: "600 13px 'Heebo', sans-serif", color: "rgba(4,3,8,.45)", letterSpacing: "1px" }}>{space.name}</span>}
        <span style={{ position: "absolute", top: "12px", right: "12px", height: "26px", padding: "0 10px", borderRadius: "999px", font: "600 12px/26px 'Heebo', sans-serif", background: b[1], color: b[2] }}>{b[0]}</span>
        <span className="num" style={{ position: "absolute", bottom: "12px", left: "12px", height: "28px", padding: "0 10px", borderRadius: "8px", font: "600 13px/28px 'Heebo', sans-serif", background: "#0F1B2D", color: "#fff" }}>{unitPrice(space, currency)}</span>
      </div>
      <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <h2 style={{ font: "600 17px 'Heebo', sans-serif", color: "#040308" }}>{space.name}</h2>
          {(space.subtitle || space.typeLabel) && <p style={{ fontSize: "13px", color: "#6B7280" }}>{space.subtitle || space.typeLabel}</p>}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
          {space.capacity ? <span className="pill num" style={{ background: "#EEF1F5", color: "#0F1B2D" }}>עד {space.capacity} משתתפים</span> : null}
          {top.map((a) => <span key={a} className="pill">{a}</span>)}
          {amen.length > 4 && <span className="pill">+{amen.length - 4}</span>}
        </div>
        {st === "busy" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px", background: "#F7F7F5", borderRadius: "10px", padding: "10px 12px" }}>
            <span className="num" style={{ fontSize: "13px", color: "#33373D" }}>{r.alternatives?.length ? "תפוס במועד הזה. פנוי באותו יום:" : r.reason || "תפוס במועד הזה."}</span>
            {r.alternatives?.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {r.alternatives.map((a) => (
                  <button key={a.start} type="button" className="chip num" style={{ minHeight: "34px", fontSize: "13px" }} onClick={() => onBook(r, clock(a.start), clock(a.end))}>{rng(clock(a.start), clock(a.end))}</button>
                ))}
              </div>
            )}
          </div>
        )}
        {st === "cap" && <p className="num" style={{ fontSize: "13px", color: "#33373D", background: "#F7F7F5", borderRadius: "10px", padding: "10px 12px" }}>החדר מתאים לעד {space.capacity} משתתפים. הקטינו את מספר המשתתפים או בחרו חדר אחר.</p>}
        {st === "quote" && <p style={{ fontSize: "13px", color: "#7A5300", background: "#FFF4DC", borderRadius: "10px", padding: "10px 12px" }}>{texts?.quoteOnlyPricing || "אירועים מתואמים מול הצוות. נחזור עם זמינות ומחיר."}</p>}
        {st === "avail" && r.price && (
          <div style={{ display: "flex", alignItems: "baseline", gap: "6px", flexWrap: "wrap" }}>
            <strong className="num" style={{ font: "600 20px 'Heebo', sans-serif", color: "#040308" }}>{plusVat(r.price.beforeVat ?? r.price.total, currency)}</strong>
            <span className="num" style={{ fontSize: "13px", color: "#6B7280" }}>{sub}</span>
          </div>
        )}
        <div style={{ display: "flex", gap: "8px", marginTop: "auto", paddingTop: "4px" }}>
          {st !== "quote" && <button type="button" className="btn btn-s" style={{ flex: 1 }} onClick={book}>פרטים וזמינות</button>}
          {st === "avail" && <button type="button" className="btn btn-p" style={{ flex: 1.4 }} onClick={book}>הזמנה ‹</button>}
          {st === "quote" && <button type="button" className="btn btn-p" style={{ flex: 1.4 }} onClick={() => onQuote(space)}>בקשת הצעת מחיר ‹</button>}
        </div>
      </div>
    </article>
  );
}
