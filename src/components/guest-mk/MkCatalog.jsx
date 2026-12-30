import { plusVat, unitPrice, bgOf, PER } from "@/components/guest-mk/mkUtil";

// Every room and office, shown as soon as the page opens, before any date or hours are chosen.
// The room-type chips and the number of people from the search narrow it. Opening a room shows its own week.
export default function MkCatalog({ spaces, types = [], att, currency, texts, onOpen, onQuote }) {
  const want = Number(att) || 0;
  const shown = spaces.filter((s) => (!types.length || types.includes(s.type)) && (!want || !s.capacity || s.capacity >= want));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginTop: "8px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "6px 16px" }}>
        <h2 style={{ font: "600 22px 'Heebo', sans-serif", color: "#040308" }}>כל החדרים והמשרדים</h2>
        <span style={{ fontSize: "14px", color: "#6B7280" }}>בחרו תאריך ושעות כדי לראות מה פנוי, או היכנסו לחדר כדי לראות את היומן שלו</span>
      </div>
      {!shown.length && <p className="card" style={{ padding: "20px", fontSize: "15px" }}>{texts?.resultsFilteredEmpty || "אין חדר שמתאים לסינון הזה."}</p>}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "20px" }}>
        {shown.map((s) => {
          const quote = s.bookingMode === "quote";
          const amen = (s.amenities || []).map((a) => a.name);
          return (
            <article key={s.spaceId} className="card" aria-label={s.name} style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
              <div style={{ position: "relative", aspectRatio: "4 / 3", background: s.images?.[0] ? `center / cover no-repeat url("${s.images[0]}")` : bgOf(s.spaceId), display: "flex", alignItems: "center", justifyContent: "center" }}>
                {!s.images?.[0] && <span aria-hidden="true" style={{ font: "600 13px 'Heebo', sans-serif", color: "rgba(4,3,8,.45)" }}>{s.name}</span>}
                {quote && <span style={{ position: "absolute", top: "12px", right: "12px", height: "26px", padding: "0 10px", borderRadius: "999px", font: "600 12px/26px 'Heebo', sans-serif", background: "#FFF4DC", color: "#7A5300" }}>הצעת מחיר</span>}
                <span className="num" style={{ position: "absolute", bottom: "12px", left: "12px", height: "28px", padding: "0 10px", borderRadius: "8px", font: "600 13px/28px 'Heebo', sans-serif", background: "#0F1B2D", color: "#fff" }}>{unitPrice(s, currency)}</span>
              </div>
              <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <h3 style={{ font: "600 17px 'Heebo', sans-serif", color: "#040308" }}>{s.name}</h3>
                  {(s.subtitle || s.typeLabel) && <p style={{ fontSize: "13px", color: "#6B7280" }}>{s.subtitle || s.typeLabel}</p>}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                  {s.capacity ? <span className="pill num" style={{ background: "#EEF1F5", color: "#0F1B2D" }}>עד {s.capacity} משתתפים</span> : null}
                  {amen.slice(0, 4).map((a) => <span key={a} className="pill">{a}</span>)}
                  {amen.length > 4 && <span className="pill">+{amen.length - 4}</span>}
                </div>
                {quote
                  ? <p style={{ fontSize: "13px", color: "#7A5300", background: "#FFF4DC", borderRadius: "10px", padding: "10px 12px" }}>{texts?.quoteOnlyPricing || "אירועים מתואמים מול הצוות. נחזור עם זמינות ומחיר."}</p>
                  : s.price && (
                    <div style={{ display: "flex", alignItems: "baseline", gap: "6px", flexWrap: "wrap" }}>
                      <strong className="num" style={{ font: "600 20px 'Heebo', sans-serif", color: "#040308" }}>{plusVat(s.price.beforeVat, currency)}</strong>
                      <span style={{ fontSize: "13px", color: "#6B7280" }}>{PER[s.price.per] || ""}</span>
                    </div>
                  )}
                <div style={{ display: "flex", gap: "8px", marginTop: "auto", paddingTop: "4px" }}>
                  {quote
                    ? <button type="button" className="btn btn-p" style={{ flex: 1 }} onClick={() => onQuote(s)}>בקשת הצעת מחיר ‹</button>
                    : <button type="button" className="btn btn-p" style={{ flex: 1 }} onClick={() => onOpen(s)}>פרטים ובחירת מועד ‹</button>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
