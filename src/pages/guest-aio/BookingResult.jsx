import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import MkShell, { MEMBER_PATH } from "@/components/guest-mk/MkShell";
import { workies, errorOf, useContent, useBooking, useNow, openPayment, clock, downloadIcs, wazeUrl, bookingIdFromUrl } from "@/lib/guestAio";
import { dayShort, durLabel, durOf, money, rng, servicePhone } from "@/components/guest-mk/mkUtil";

// While the payment is being checked the booking is read again, for a limited time.
const POLL = { processing: { every: 3000, until: 60_000 }, payment_opened: { every: 5000, until: 120_000 } };
const ICON = {
  ok: ["#E3F4EA", <path key="p" d="M5 12l5 5L20 7" />, "#146C3B"],
  wait: ["#FFF4DC", <g key="p"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></g>, "#7A5300"],
  bad: ["#FDF1EF", <path key="p" d="M6 6l12 12M18 6L6 18" />, "#9B2C20"],
};

// What the customer is told and offered in each state. Only the server's status decides.
function view(b, held, waitedOut) {
  switch (b.status) {
    case "confirmed": return { icon: "ok", title: "ההזמנה אושרה", text: "אישור ההזמנה נשלח למייל. חשבונית מס תישלח אליך במייל אוטומטית בשעה 15:25.", done: true };
    case "paid_review": return { icon: "ok", title: "התשלום התקבל · ממתינה לאישור", text: "כשהצוות מאשר, תקבלו מייל.", done: true };
    case "processing": return { icon: "wait", title: "בודקים את התשלום", text: waitedOut ? "האישור יגיע למייל. אין צורך לשלם שוב." : "זה לוקח כמה שניות, והמסך מתעדכן לבד." };
    case "payment_opened": return { icon: "wait", title: "שילמתם? אל תשלמו שוב", text: "האישור מגיע תוך דקה או שתיים, והמסך מתעדכן לבד.", pay: "עוד לא שילמתי, לתשלום", quiet: true, clock: held };
    case "awaiting_payment":
      if (b.lastPaymentFailed) return { icon: "bad", title: "התשלום לא עבר", text: "לא בוצע חיוב.", pay: "נסו שוב", clock: held };
      return held ? { icon: "wait", title: "המועד שמור עבורך", text: "נשאר רק לשלם.", pay: "המשך לתשלום", clock: true } : { icon: "bad", title: "המועד שוחרר", text: "עבר הזמן לתשלום. אפשר לנסות לשמור אותו שוב.", pay: "שמירת המועד שוב" };
    case "with_staff": return { icon: "ok", title: "קיבלנו את ההזמנה · ניצור קשר", text: "ההזמנה אצל צוות Workies, והם יחזרו אליך להשלמה." };
    case "cancelled": case "completed": return { icon: "wait", title: b.statusLabel, fresh: true };
    default: return { icon: "wait", title: b.statusLabel };
  }
}
const TRACK = { awaiting_payment: 1, payment_opened: 1, processing: 1, paid_review: 2, confirmed: 3 };
const pad = (n) => String(n).padStart(2, "0");

// Screen 5 of the mockup: after the payment page. The booking is read by the id in the address.
export default function BookingResult() {
  const params = useSearchParams()[0];
  const bookingId = params.get("booking") || bookingIdFromUrl();
  const navigate = useNavigate();
  const content = useContent();
  const now = useNow();
  const [watch, setWatch] = useState({ status: null, at: 0 });
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);
  const [taken, setTaken] = useState(false);
  const query = useBooking(bookingId, (q) => {
    const current = q.state.data?.booking?.status;
    const poll = POLL[current];
    if (!poll) return false;
    return watch.status !== current || Date.now() - watch.at < poll.until ? poll.every : false;
  });
  const booking = query.data?.booking;
  const status = booking?.status;
  useEffect(() => { if (status) setWatch({ status, at: Date.now() }); }, [status]);

  const pay = async () => {
    setPaying(true); setPayError(null);
    const res = await workies("pay", { bookingId });
    if (res.ok && res.data.paymentUrl) return openPayment(res.data.paymentUrl);
    setPaying(false);
    const code = res.data?.error?.code;
    if (res.ok || code === "RULE_VIOLATION") return query.refetch();
    if (code === "SLOT_TAKEN") return setTaken(true);
    setPayError(errorOf(res).message);
  };

  const { texts = {}, contact } = content.data || {};
  const home = () => navigate("/book-new");
  const box = (children) => (
    <MkShell onHome={home} texts={texts} contact={contact}>
      <section style={{ maxWidth: "720px", margin: "16px auto 0", display: "flex", flexDirection: "column", gap: "20px" }}>{children}</section>
    </MkShell>
  );

  if (!bookingId || query.error?.code === "NOT_FOUND") {
    return box(
      <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
        <h1 style={{ font: "600 24px 'Heebo', sans-serif", color: "#040308" }}>לא מצאנו את ההזמנה</h1>
        <Link to="/book-new" className="btn btn-p">הזמנה נוספת ‹</Link>
      </div>,
    );
  }
  if (!booking) {
    return box(query.error
      ? <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}><p role="alert" style={{ color: "#9B2C20" }}>{query.error.message}</p><button type="button" className="btn btn-p" onClick={() => query.refetch()}>נסו שוב</button></div>
      : <div className="card" style={{ padding: "24px" }}><p role="status">טוענים את ההזמנה…</p></div>);
  }

  const left = booking.holdExpiresAt ? new Date(booking.holdExpiresAt).getTime() - now : 0;
  const waitedOut = !!POLL[status] && watch.status === status && now - watch.at >= POLL[status].until;
  const v = taken ? { icon: "bad", title: "המועד נתפס בינתיים", text: "מישהו אחר תפס את המועד. לא בוצע חיוב.", other: true } : view(booking, left > 0, waitedOut);
  const [bg, glyph, stroke] = ICON[v.icon];
  const start = booking.start ? clock(booking.start) : null;
  const end = booking.end ? clock(booking.end) : null;
  const date = booking.start ? booking.start.slice(0, 10) : null;
  const facts = [
    { k: "חדר", v: booking.spaceName },
    date && { k: "תאריך", v: `${dayShort(date)}.${date.slice(0, 4)}` },
    start && end && { k: "שעות", v: `${rng(start, end)} · ${durLabel(durOf(start, end))}` },
    booking.participants && { k: "משתתפים", v: String(booking.participants) },
    booking.bookingNumber && { k: "מספר הזמנה", v: booking.bookingNumber },
    booking.statusLabel && { k: "מצב", v: booking.statusLabel },
  ].filter(Boolean);
  const step = TRACK[status];
  const track = [["המועד נשמר"], ["התשלום התקבל"], ["ההזמנה אושרה"]].map(([label], i) => ({ label, done: step > i, current: step === i + 1 && i < 2 && status === "processing" }));
  const secs = Math.max(0, Math.floor(left / 1000));
  const address = contact?.address;
  const closed = ["cancelled", "completed"].includes(status);

  return box(
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "8px", alignItems: "flex-start" }} aria-live="polite">
        <span aria-hidden="true" style={{ width: "48px", height: "48px", borderRadius: "50%", background: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">{glyph}</svg>
        </span>
        <h1 style={{ font: "600 32px 'Heebo', sans-serif", color: "#040308" }}>{v.title}</h1>
        <p className="num" style={{ fontSize: "15px" }}>{[booking.bookingNumber && `מספר הזמנה ${booking.bookingNumber}`, v.text].filter(Boolean).join(" · ")}</p>
        {booking.test && <span className="pill">הזמנת ניסיון</span>}
      </div>

      {(v.pay || v.other || v.fresh || payError) && (
        <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
          {v.clock && left > 0 && <span className="num" style={{ fontSize: "14px" }}>המועד שמור עבורך עוד <strong dir="ltr">{pad(Math.floor(secs / 60))}:{pad(secs % 60)}</strong></span>}
          {payError && <p role="alert" style={{ fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{payError}</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {v.pay && <button type="button" className={v.quiet ? "btn btn-s" : "btn btn-p"} disabled={paying} onClick={pay}>{paying ? "פותחים את דף התשלום…" : `${v.pay} ‹`}</button>}
            {(v.other || v.fresh) && <Link to="/book-new" className="btn btn-p">{v.other ? "בחירת מועד אחר ‹" : "הזמנה חדשה ‹"}</Link>}
          </div>
        </div>
      )}

      {step && !taken && (
        <div className="card" style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "14px" }}>
          <strong style={{ fontSize: "15px", color: "#040308" }}>מצב ההזמנה</strong>
          <ol aria-label="מצב ההזמנה" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px" }}>
            {track.map((t, i) => (
              <li key={t.label} style={{ display: "flex", flexDirection: "column", gap: "6px", alignItems: "flex-start" }}>
                <span aria-hidden="true" style={{ width: "28px", height: "28px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", font: "600 13px 'Heebo', sans-serif", background: t.done ? "#146C3B" : t.current ? "#FFC55A" : "#ECECEA", color: t.done ? "#fff" : "#040308" }}>{t.done ? "✓" : i + 1}</span>
                <span style={{ fontSize: "13px", fontWeight: 600, color: "#040308" }}>{t.label}</span>
                <span className="num" style={{ fontSize: "12px", color: "#6B7280" }}>{t.done ? "בוצע" : t.current ? "בבדיקה" : "ממתין"}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
          {facts.map((f) => <div key={f.k} style={{ display: "flex", flexDirection: "column", gap: "2px" }}><span style={{ fontSize: "13px", color: "#6B7280" }}>{f.k}</span><strong className="num" style={{ color: "#040308" }}>{f.v}</strong></div>)}
        </div>
        {status !== "cancelled" && booking.price && (
          <dl style={{ margin: 0, borderTop: "1px solid #E6E6E1", paddingTop: "14px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
            {booking.price.beforeVat != null && <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><dt>לפני מע״מ</dt><dd className="num" style={{ margin: 0, color: "#040308" }}>{money(booking.price.beforeVat)}</dd></div>}
            {booking.price.vat != null && <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><dt>מע״מ</dt><dd className="num" style={{ margin: 0, color: "#040308" }}>{money(booking.price.vat)}</dd></div>}
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", fontWeight: 600, color: "#040308" }}><dt>{v.done ? "סה״כ ששולם" : "סה״כ כולל מע״מ"}</dt><dd className="num" style={{ margin: 0 }}>{money(booking.price.total)}</dd></div>
          </dl>
        )}
        {v.done && (address || texts.guestArrivalInfo) && (
          <div style={{ borderTop: "1px solid #E6E6E1", paddingTop: "14px", display: "flex", flexDirection: "column", gap: "4px", fontSize: "14px" }}>
            <strong style={{ color: "#040308" }}>הוראות הגעה</strong>
            {address && <span>{address}</span>}
            {texts.guestArrivalInfo && <span style={{ whiteSpace: "pre-line" }}>{texts.guestArrivalInfo}</span>}
          </div>
        )}
      </div>

      {v.done && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {booking.start && booking.end && <button type="button" className="btn btn-s" onClick={() => downloadIcs(booking, address)}>הוספה ליומן</button>}
          {address && <a className="btn btn-s" href={wazeUrl(address)} target="_blank" rel="noreferrer">ניווט ב-Waze</a>}
          <Link to="/book-new" className="btn btn-s" style={{ marginInlineStart: "auto" }}>הזמנה נוספת</Link>
          <Link to={MEMBER_PATH} className="btn btn-p">ההזמנות שלי ‹</Link>
        </div>
      )}

      {!closed && (
        <p style={{ fontSize: "13px", color: "#6B7280" }}>
          ביטול או שינוי מועד, עד 24 שעות לפני המועד: בפנייה לשירות הלקוחות של Workies בטלפון, במייל או בוואטסאפ
          {servicePhone(contact) && <> · שירות לקוחות: <a href={`tel:${servicePhone(contact)}`} dir="ltr">{servicePhone(contact)}</a></>}
          {contact?.email && <> · <a href={`mailto:${contact.email}`} dir="ltr">{contact.email}</a></>}
        </p>
      )}
    </>,
  );
}
