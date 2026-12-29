import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { workies, errorOf, useSpace, usePrice, useCalendar, priceParams, bookBody, savedDetails, keepDetails, addDays, todayIL, clock, openPayment, safeHtml } from "@/lib/guestAio";
import MkWeekGrid from "@/components/guest-mk/MkWeekGrid";
import { DOW, dowOf, short, dayShort, durLabel, durOf, money, plusVat, unitPrice, bgOf, rng, termsPoints, withPolicy } from "@/components/guest-mk/mkUtil";
import MkPackages, { packagesFor, rowsOf, pkgLabel, plain, qty } from "@/components/guest-mk/MkPackages";

const EMPTY = { firstName: "", lastName: "", phone: "", email: "", idNumber: "", business: false, businessName: "", address: "", companyId: "", noIsraeliId: false, notes: "", remember: false };
const LABELS = { room: "בחירת חדר ומועד", addons: "תוספות", details: "פרטי ההזמנה", summary: "סיכום ותשלום" };
const DETAILS = ["firstName", "lastName", "phone", "email", "taxId", "businessName", "address", "noIsraeliId", "notes"];
const ROOM = ["participants", "title", "start", "end", "date"];
const weekStart = (d) => addDays(d, -dowOf(d));
const errStyle = { fontSize: "13px", color: "#9B2C20" };
const alertBox = { display: "flex", flexDirection: "column", gap: "8px", border: "1px solid #F1C4BF", background: "#FDF1EF", borderRadius: "12px", padding: "12px 14px" };
const check = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#146C3B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);
const cardIcon = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7A5300" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>
);

// Screen 4 of the mockup: from the room page to the payment page, with the steps bar on top
// and, from the details step on, the booking summary at the side.
export default function MkCheckout({ chosen, strip, searched, texts, contact, currency, onBack, onQuote }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [spaceId, setSpaceId] = useState(chosen.space.spaceId);
  const [step, setStep] = useState("room");
  const [sel, setSel] = useState({ date: chosen.date, start: chosen.start, end: chosen.end });
  const [people, setPeople] = useState(chosen.people || 1);
  const [title, setTitle] = useState("");
  const [picks, setPicks] = useState({});
  const [coupon, setCoupon] = useState("");
  const [couponText, setCouponText] = useState("");
  const [couponOpen, setCouponOpen] = useState(false);
  const [pkgPick, setPkgPick] = useState(null);
  const [form, setForm] = useState(() => ({ ...EMPTY, ...savedDetails() }));
  const [errs, setErrs] = useState({});
  const [accepted, setAccepted] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [taken, setTaken] = useState(null);
  const [img, setImg] = useState(0);
  const [week, setWeek] = useState(() => weekStart(chosen.date || todayIL()));
  const attempt = useRef({});
  const sending = useRef(false);

  const stripSpace = strip.find((r) => r.space.spaceId === spaceId)?.space;
  const base = stripSpace || chosen.space;
  const info = useSpace(spaceId);
  const space = { ...base, ...(info.data?.space || {}) };
  const byDay = space.soldBy === "day";
  const params = priceParams(space, sel, people, picks, coupon);
  const price = usePrice(params);
  const quote = params && !price.isPlaceholderData ? price.data : null;
  const p = quote?.price;
  const cal = useCalendar(spaceId, week);
  const days = cal.data?.days || [];

  const steps = ["room", ...(info.data?.addons?.length ? ["addons"] : []), "details", "summary"];
  const at = steps.indexOf(step);
  const go = (to, problem = null) => { setStep(to); setError(problem); window.scrollTo({ top: 0 }); };
  const prev = () => (at ? go(steps[at - 1]) : onBack());
  const backLabel = at ? `› חזרה ל${LABELS[steps[at - 1]]}` : "› חזרה לתוצאות";
  const pickSlot = (s) => { setSel(s); setTaken(null); setError(null); };
  const switchRoom = (id) => { setSpaceId(id); setImg(0); setPicks({}); setTaken(null); setError(null); };

  const dur = byDay ? 0 : durOf(sel.start, sel.end);
  const hasSel = !!sel.date && (byDay || (sel.start && sel.end));
  const big = !hasSel ? "—" : byDay ? "יום שלם" : durLabel(dur);
  const whenLine = hasSel ? `יום ${DOW[dowOf(sel.date)]} · ${short(sel.date)} · ${byDay ? `${rng(space.dayHours?.from || "08:00", space.dayHours?.to || "20:00")}` : `${rng(sel.start, sel.end)}`}` : "בחרו מועד ביומן";
  const priceLine = p ? plusVat(p.beforeVat, currency) : quote && !quote.available ? "" : price.isFetching ? "מחשבים…" : "";
  const blocked = !!quote && !quote.available;
  const total = p?.total;
  const staffOnly = form.noIsraeliId || quote?.payOnline === false;

  // The details the server needs; anything missing is marked under its field.
  const validate = () => {
    const e = {};
    const need = (k, msg = "שדה חובה") => { if (!String(form[k] || "").trim()) e[k] = msg; };
    need("firstName"); need("lastName"); need("phone"); need("email");
    if (form.business) { need("businessName"); need("companyId"); } else if (!form.noIsraeliId) need("idNumber");
    setErrs(e);
    return !Object.keys(e).length;
  };

  const send = async (finish) => {
    if (sending.current) return;
    sending.current = true;
    const body = bookBody(finish, params, title, form, info.data?.terms || []);
    if (pkgNote) body.notes = [body.notes, pkgNote].filter(Boolean).join("\n");
    const key = JSON.stringify(body);
    if (attempt.current.key !== key) attempt.current = { key, id: crypto.randomUUID() };
    setBusy(finish); setError(null); setTaken(null);
    const res = await workies("book", body, attempt.current.id);
    if (res.status !== 0) attempt.current = {};
    if (res.ok && finish === "pay" && res.data.paymentUrl) return openPayment(res.data.paymentUrl);
    if (res.ok) return navigate(`/booking?booking=${encodeURIComponent(res.data.booking.bookingId)}`);
    sending.current = false;
    setBusy(null);
    if (res.status === 409 && res.data?.error?.code === "SLOT_TAKEN") return slotTaken();
    const problem = errorOf(res);
    const field = problem.field?.split(".").pop() || null;
    if (DETAILS.includes(field)) { setErrs({ [field === "taxId" ? (form.business ? "companyId" : "idNumber") : field]: problem.message }); return go("details", { ...problem, field }); }
    return go(ROOM.includes(field) ? "room" : "summary", { ...problem, field });
  };

  const slotTaken = async () => {
    setTaken({ loading: true, options: [] });
    qc.invalidateQueries({ queryKey: ["aio-calendar"] });
    const res = await workies("search", {
      date: sel.date, start: byDay ? space.dayHours?.from || "08:00" : sel.start,
      duration: byDay ? 60 : dur, participants: Number(people),
    });
    const row = res.ok ? res.data.results.find((r) => r.space.spaceId === spaceId) : null;
    setTaken({ loading: false, options: byDay ? [] : row?.alternatives || [] });
  };

  const fitting = strip.filter((r) => !r.space.capacity || r.space.capacity >= Number(people));
  const list = fitting.some((r) => r.space.spaceId === spaceId) ? fitting : strip;
  const idx = Math.max(0, list.findIndex((r) => r.space.spaceId === spaceId));
  const sameAsSearch = searched && sel.date === searched.date && sel.start === searched.start && sel.end === searched.end;
  const images = space.images || [];
  const facts = [space.sizeSqm && `${space.sizeSqm} מ״ר`, space.capacity && `עד ${space.capacity} משתתפים`, space.floor && `קומה ${space.floor}`, space.price && unitPrice(space, currency)].filter(Boolean).join(" · ");
  const amen = [...(space.amenities || []).map((a) => (a.paid ? `${a.name} · בתוספת תשלום` : a.name)), ...(space.included || [])];
  const lines = p ? [
    ...p.lines.map((l) => ({ label: l.label, value: money(l.amount, currency) })),
    { label: "לפני מע״מ", value: money(p.beforeVat, currency) },
    { label: `מע״מ ${Math.round((p.vatRate || 0.18) * 100)}%`, value: money(p.vat, currency) },
  ] : [];
  // With a package picked, the booking is drawn from the package: the room line goes to zero and the package price is charged.
  // AIO does not sell packages through the guest API yet, so such an order goes to the team with the package request in its notes.
  const plan = packagesFor(space);
  const units = byDay ? 1 : dur / 60;
  const pkg = plan && pkgPick != null && p ? rowsOf(plan)[pkgPick] : null;
  const roomLine = p?.lines?.find((l) => l.kind === "space") || p?.lines?.[0];
  const otherLines = p ? p.lines.filter((l) => l !== roomLine && l.kind !== "discount") : [];
  const vatRate = p?.vatRate || 0.18;
  const pkgBefore = pkg ? pkg.total + otherLines.reduce((sum, l) => sum + (l.amount || 0), 0) : null;
  const shown = pkg ? [
    { label: pkgLabel(plan, pkg), value: money(pkg.total, currency) },
    { label: `${roomLine?.label || space.name}: ${qty(units, plan)} מתוך החבילה`, value: money(0, currency) },
    ...otherLines.map((l) => ({ label: l.label, value: money(l.amount, currency) })),
    { label: "לפני מע״מ", value: money(pkgBefore, currency) },
    { label: `מע״מ ${Math.round(vatRate * 100)}%`, value: money(pkgBefore * vatRate, currency) },
  ] : lines;
  const shownTotal = pkg ? Math.round(pkgBefore * (1 + vatRate) * 100) / 100 : total;
  const left = pkg ? pkg.n - units : 0;
  const toStaff = staffOnly || !!pkg;
  const pkgNote = pkg ? `בקשה לרכישת ${pkgLabel(plan, pkg)} (${plain(pkg.total)} לפני מע״מ) ולניצול ${qty(units, plan)} ממנה להזמנה הזו. יתרה בחבילה: ${qty(left, plan)}. סה״כ לתשלום: ${plain(shownTotal)} כולל מע״מ.` : "";
  const pickPkg = (i) => { setPkgPick(i); if (i != null) { setCoupon(""); setCouponText(""); setCouponOpen(false); } };
  const points = termsPoints(texts?.guestTermsPoints);
  const terms = info.data?.terms || [];
  const shownTerms = withPolicy(terms);
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) });
  const booker = [form.firstName, form.lastName].filter((x) => x.trim()).join(" ");

  if (info.error) {
    return (
      <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
        <p role="alert" style={errStyle}>{info.error.message}</p>
        <button type="button" className="btn btn-s" onClick={onBack}>› חזרה לתוצאות</button>
      </div>
    );
  }

  return (
    <section aria-labelledby="h-checkout" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px" }}>
        <button type="button" className="btn-t" onClick={onBack}>› חזרה לתוצאות</button>
        <h1 id="h-checkout" style={{ font: "600 24px 'Rubik', sans-serif", color: "#040308", marginInlineStart: "8px" }}>הזמנת {space.name}</h1>
      </div>
      <ol aria-label="שלבי ההזמנה" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`, gap: "8px" }}>
        {steps.map((s, i) => (
          <li key={s} aria-current={i === at ? "step" : undefined} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {i < at ? (
              <button type="button" className="stepgo" onClick={() => go(s)} aria-label={`חזרה לשלב ${LABELS[s]}`}>
                <span style={{ height: "6px", borderRadius: "3px", background: "#FFC55A", display: "block", width: "100%" }} />
                <span style={{ fontSize: "13px", color: "#0F1B2D", fontWeight: 500 }}>✓ {i + 1} {LABELS[s]}</span>
              </button>
            ) : (
              <>
                <span style={{ height: "6px", borderRadius: "3px", background: i === at ? "#FFC55A" : "#E6E6E1" }} />
                <span style={{ fontSize: "13px", fontWeight: i === at ? 600 : 400, color: i === at ? "#040308" : "#6B7280" }}>{i + 1} {LABELS[s]}</span>
              </>
            )}
          </li>
        ))}
      </ol>

      <div style={{ display: "flex", flexWrap: "wrap-reverse", gap: "24px", alignItems: "flex-end" }}>
        <div style={{ flex: "999 1 520px", minWidth: 0, display: "flex", flexDirection: "column", gap: "16px" }}>
          {step === "room" && (
            <>
              {list.length > 1 && (
                <div className="card" style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                    <h2 className="num" style={{ font: "600 16px 'Rubik', sans-serif", color: "#040308" }}>{`חדרים שמתאימים ל-${people} משתתפים · ${idx + 1} מתוך ${list.length}`}</h2>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button type="button" className="btn btn-s" style={{ height: "36px", width: "36px", padding: 0 }} aria-label="החדר הקודם" onClick={() => switchRoom(list[(idx - 1 + list.length) % list.length].space.spaceId)}>›</button>
                      <button type="button" className="btn btn-s" style={{ height: "36px", width: "36px", padding: 0 }} aria-label="החדר הבא" onClick={() => switchRoom(list[(idx + 1) % list.length].space.spaceId)}>‹</button>
                    </div>
                  </div>
                  <div role="list" aria-label="חדרים מתאימים" style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "4px" }}>
                    {list.map((r) => {
                      const on = r.space.spaceId === spaceId;
                      const st = sameAsSearch ? (r.available === true ? ["פנוי במועד שבחרת", "#146C3B"] : r.available === false ? ["תפוס במועד שבחרת", "#9B2C20"] : null) : null;
                      return (
                        <div role="listitem" key={r.space.spaceId} style={{ flex: "none" }}>
                          <button type="button" className={on ? "rc rc-on" : "rc"} aria-pressed={on} onClick={() => switchRoom(r.space.spaceId)}>
                            <span aria-hidden="true" style={{ display: "block", width: "100%", aspectRatio: "4 / 3", borderRadius: "8px", background: r.space.images?.[0] ? `center / cover no-repeat url("${r.space.images[0]}")` : bgOf(r.space.spaceId) }} />
                            <strong style={{ fontSize: "14px", color: "#040308", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.space.name}</strong>
                            <span className="num" style={{ fontSize: "12px", color: "#6B7280" }}>{[r.space.capacity && `עד ${r.space.capacity}`, r.space.price && unitPrice(r.space, currency)].filter(Boolean).join(" · ")}</span>
                            {st && <span className="num" style={{ fontSize: "12px", fontWeight: 600, color: st[1] }}>{st[0]}</span>}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="card" style={{ overflow: "hidden", display: "flex", flexWrap: "wrap" }}>
                <div style={{ flex: "3 1 420px", minWidth: 0, display: "flex", flexDirection: "column" }}>
                  <div style={{ position: "relative", height: "280px", background: images[img] ? `center / cover no-repeat url("${images[img]}")` : bgOf(spaceId), display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {!images.length && <span aria-hidden="true" className="num" style={{ font: "600 14px 'Rubik', sans-serif", color: "rgba(4,3,8,.45)" }}>{space.name}</span>}
                    {images.length > 1 && (
                      <>
                        <button type="button" aria-label="התמונה הקודמת" onClick={() => setImg((img - 1 + images.length) % images.length)} style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", width: "40px", height: "40px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.92)", cursor: "pointer", fontSize: "18px", color: "#040308" }}>›</button>
                        <button type="button" aria-label="התמונה הבאה" onClick={() => setImg((img + 1) % images.length)} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", width: "40px", height: "40px", borderRadius: "50%", border: "none", background: "rgba(255,255,255,.92)", cursor: "pointer", fontSize: "18px", color: "#040308" }}>‹</button>
                      </>
                    )}
                    {images.length > 0 && <span className="num" style={{ position: "absolute", bottom: "12px", left: "12px", background: "rgba(4,3,8,.62)", color: "#fff", fontSize: "12px", padding: "3px 8px", borderRadius: "6px" }}>{img + 1} מתוך {images.length}</span>}
                  </div>
                  {images.length > 1 && (
                    <div style={{ display: "flex", gap: "8px", padding: "10px 12px", overflowX: "auto" }}>
                      {images.map((src, i) => (
                        <button key={src + i} type="button" aria-label={`תמונה ${i + 1}`} aria-current={i === img} onClick={() => setImg(i)}
                          style={{ width: "72px", height: "48px", flex: "none", borderRadius: "8px", background: `center / cover no-repeat url("${src}")`, border: i === img ? "2px solid #0F1B2D" : "1px solid #E6E6E1", cursor: "pointer" }} />
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ flex: "2 1 280px", minWidth: 0, padding: "20px 22px", display: "flex", flexDirection: "column", gap: "12px", borderInlineStart: "1px solid #F0F0EC" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <strong style={{ fontSize: "20px", color: "#040308" }}>{space.name}</strong>
                    {facts && <span className="num" style={{ fontSize: "13px", color: "#6B7280" }}>{facts}</span>}
                  </div>
                  <div className="num" aria-live="polite" style={{ border: "2px solid #FFC55A", background: "#FFF8E8", borderRadius: "12px", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontSize: "12px", color: "#7A5300" }}>נבחרו</span>
                    <strong style={{ font: "600 24px 'Rubik', sans-serif", color: "#040308" }}>{big}</strong>
                    <span style={{ fontSize: "13px", color: "#33373D" }}>{whenLine}</span>
                    {priceLine && <span style={{ fontSize: "14px", fontWeight: 600, color: "#040308" }}>{priceLine}</span>}
                  </div>
                  {(space.description || space.subtitle) && <p style={{ fontSize: "14px", lineHeight: 1.6, whiteSpace: "pre-line" }}>{space.description || space.subtitle}</p>}
                  {space.approvalRequired && <p role="note" style={{ fontSize: "13px", color: "#7A5300", background: "#FFF4DC", borderRadius: "10px", padding: "8px 12px" }}>ההזמנה מאושרת אחרי שהצוות בודק אותה</p>}
                  {amen.length > 0 && (
                    <>
                      <span style={{ fontSize: "13px", fontWeight: 500, color: "#040308" }}>מה כלול</span>
                      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}>
                        {amen.map((a, i) => <li key={a + i} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>{check}{a}</li>)}
                      </ul>
                    </>
                  )}
                </div>
              </div>

              <div className="card" style={{ overflow: "hidden" }}>
                <div style={{ padding: "14px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px 14px", borderBottom: "1px solid #F0F0EC" }}>
                  <h2 style={{ font: "600 16px 'Rubik', sans-serif", color: "#040308" }}>זמינות {space.name}</h2>
                  <div style={{ display: "flex", gap: "8px", marginInlineStart: "auto", alignItems: "center" }}>
                    <button type="button" className="btn btn-s" style={{ height: "36px", padding: "0 12px", fontSize: "14px" }} disabled={week <= weekStart(todayIL())} onClick={() => setWeek(addDays(week, -7))}>› שבוע קודם</button>
                    <strong className="num" style={{ fontSize: "14px", color: "#040308" }}>{`${rng(short(week), short(addDays(week, 6)))}.${addDays(week, 6).slice(0, 4)}`}</strong>
                    <button type="button" className="btn btn-s" style={{ height: "36px", padding: "0 12px", fontSize: "14px" }} onClick={() => setWeek(addDays(week, 7))}>שבוע הבא ‹</button>
                  </div>
                </div>
                <div style={{ padding: "8px 20px", display: "flex", flexWrap: "wrap", gap: "6px 16px", fontSize: "12px", color: "#33373D", background: "#FCFCFA", borderBottom: "1px solid #F0F0EC" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}><span aria-hidden="true" style={{ width: "14px", height: "14px", borderRadius: "3px", border: "1px solid #D9D9D3", background: "#fff" }} />{byDay ? "פנוי · לחיצה לבחירה" : "פנוי · לחיצה או גרירה לבחירה"}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}><span aria-hidden="true" style={{ width: "14px", height: "14px", borderRadius: "3px", background: "#FFC55A" }} />הבחירה שלך</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}><span aria-hidden="true" style={{ width: "14px", height: "14px", borderRadius: "3px", background: "repeating-linear-gradient(-45deg,#E6E6E0 0 3px,#DCDCD5 3px 5px)" }} />תפוס</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "6px" }}><span aria-hidden="true" style={{ width: "14px", height: "14px", borderRadius: "3px", background: "repeating-linear-gradient(-45deg,#F4F4F0 0 3px,#E9E9E4 3px 5px)" }} />סגור</span>
                </div>
                {cal.isLoading && <p style={{ padding: "24px 20px", fontSize: "14px", color: "#6B7280" }}>טוענים את היומן…</p>}
                {cal.error && <p role="alert" style={{ ...errStyle, padding: "16px 20px" }}>{cal.error.message}</p>}
                {days.length > 0 && !byDay && (
                  <div style={{ opacity: cal.isFetching ? 0.6 : 1, transition: "opacity .2s" }}>
                    <MkWeekGrid days={days} space={space} sel={sel} onSel={pickSlot} />
                  </div>
                )}
                {days.length > 0 && byDay && (
                  <div style={{ overflowX: "auto" }}>
                    <div style={{ display: "grid", gridTemplateColumns: `repeat(${days.length}, minmax(84px, 1fr))`, gridTemplateRows: "48px 62px", minWidth: "620px" }}>
                      {days.map((d, c) => (
                        <div key={d.date} style={{ gridColumn: c + 1, gridRow: 1, borderBottom: "1px solid #E6E6E1", borderTop: `3px solid ${d.date === todayIL() ? "#FFC55A" : "transparent"}`, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
                          <strong style={{ fontSize: "12px", color: "#040308" }}>{d.date === todayIL() ? "היום" : `יום ${DOW[dowOf(d.date)]}`}</strong>
                          <span className="num" style={{ fontSize: "11px", color: "#6B7280" }}>{short(d.date)}</span>
                        </div>
                      ))}
                      {days.map((d, c) => {
                        const style = { gridColumn: c + 1, gridRow: 2 };
                        const past = d.date < todayIL();
                        if (!d.open) {
                          return d.byQuote && !past
                            ? <button key={d.date} type="button" className="hc hc-fri" style={style} onClick={() => onQuote(space, d.date, people)}>הצעת מחיר</button>
                            : <span key={d.date} className="hc hc-x" style={style}>{d.note || "סגור"}</span>;
                        }
                        if (past || d.busy?.length) return <span key={d.date} className={past ? "hc hc-x" : "hc hc-busy"} style={style}>{past ? "" : "תפוס"}</span>;
                        const on = sel.date === d.date;
                        return <button key={d.date} type="button" className={on ? "hc hc-on" : "hc"} style={style} aria-pressed={on} onClick={() => pickSlot({ date: d.date, start: "", end: "" })}>{on ? "הבחירה שלך" : "פנוי"}</button>;
                      })}
                    </div>
                  </div>
                )}
                {!byDay && days.some((d) => !d.open && d.byQuote && d.date >= todayIL()) && (
                  <p style={{ padding: "10px 20px 0", fontSize: "13px", color: "#6B7280" }}>
                    בימי שישי ובחגים מזמינים בהצעת מחיר.{" "}
                    <button type="button" className="btn-t" style={{ fontSize: "13px" }} onClick={() => onQuote(space, days.find((d) => !d.open && d.byQuote && d.date >= todayIL()).date, people)}>בקשת הצעת מחיר</button>
                  </p>
                )}
                {(blocked || (error && step === "room")) && (
                  <div role="alert" style={{ ...alertBox, margin: "14px 20px 0" }}>
                    <span className="num" style={{ fontSize: "14px", color: "#9B2C20" }}>{blocked ? quote.reason || "המועד הזה כבר לא פנוי. בחרו שעה אחרת ביומן." : error.message}</span>
                    <button type="button" className="btn btn-s" style={{ alignSelf: "flex-start", height: "40px" }} onClick={() => onQuote(space, sel.date, people)}>בקשת הצעת מחיר לתאריך הזה</button>
                  </div>
                )}
                <div style={{ padding: "16px 20px 0", display: "flex", flexWrap: "wrap", gap: "16px 24px", alignItems: "flex-end", borderTop: "1px solid #F0F0EC", marginTop: "14px" }}>
                  <div className="field"><span id="lbl-att2">משתתפים</span>
                    <div role="group" aria-labelledby="lbl-att2" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <button type="button" className="stp" aria-label="הפחתת משתתף" onClick={() => setPeople(Math.max(1, Number(people) - 1))}>−</button>
                      <span className="num" aria-live="polite" style={{ minWidth: "36px", textAlign: "center", font: "600 18px 'Rubik', sans-serif", color: "#040308" }}>{people}</span>
                      <button type="button" className="stp" aria-label="הוספת משתתף" onClick={() => setPeople(Math.min(space.capacity || 80, Number(people) + 1))}>+</button>
                      {space.capacity ? <span className="num" style={{ fontSize: "13px", color: "#6B7280" }}>עד {space.capacity}</span> : null}
                    </div>
                  </div>
                  <label className="field" style={{ flex: "1 1 260px", maxWidth: "420px" }}>כותרת לפגישה (לא חובה)
                    <input className="inp" type="text" maxLength={120} placeholder="למשל: ישיבת הנהלה רבעונית" value={title} onChange={(e) => setTitle(e.target.value)} />
                  </label>
                </div>
                <div style={{ height: "18px" }} />
              </div>

              <div role="region" aria-label="הבחירה שלך" style={{ position: "sticky", bottom: "12px", zIndex: 6, background: "#0F1B2D", color: "#fff", borderRadius: "16px", padding: "14px 20px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 24px", boxShadow: "0 10px 30px rgba(4,3,8,.25)" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                  <span style={{ fontSize: "12px", color: "#C9D0DB" }}>ההזמנה שלך</span>
                  <strong className="num" aria-live="polite" style={{ font: "600 22px 'Rubik', sans-serif", color: "#FFC55A" }}>{big}</strong>
                </div>
                <div className="num" style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "14px" }}>
                  <span>{space.name} · {people} משתתפים</span>
                  <span>{whenLine}</span>
                </div>
                {priceLine && <strong className="num" style={{ fontSize: "16px" }}>{priceLine}</strong>}
                <button type="button" className="btn-back" onClick={onBack}>› לכל החדרים</button>
                <button type="button" className="btn btn-p" style={{ marginInlineStart: "auto", height: "48px", padding: "0 28px" }} disabled={!quote?.available} onClick={() => go(steps[1])}>המשך להזמנה ‹</button>
              </div>
            </>
          )}

          {step === "addons" && (
            <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <h2 style={{ font: "600 18px 'Rubik', sans-serif", color: "#040308" }}>תוספות</h2>
                <p style={{ fontSize: "14px", color: "#6B7280" }}>אפשר להוסיף עכשיו או לדלג. המחירים לפני מע״מ.</p>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {info.data.addons.map((a) => {
                  const q = picks[a.addonId] || 0;
                  const setQ = (n) => setPicks({ ...picks, [a.addonId]: Math.max(0, a.allowQuantity ? n : Math.min(1, n)) });
                  return (
                    <div key={a.addonId} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 16px", border: "1px solid #E6E6E1", borderRadius: "12px", padding: "14px 16px" }}>
                      <div style={{ flex: "1 1 220px", display: "flex", flexDirection: "column", gap: "2px" }}>
                        <strong style={{ color: "#040308" }}>{a.name}</strong>
                        {a.description && <span style={{ fontSize: "13px", color: "#6B7280" }}>{a.description}</span>}
                        {a.price && <span className="num" style={{ fontSize: "13px", color: "#6B7280" }}>{money(a.price.beforeVat, currency)}{a.allowQuantity ? " ליחידה" : ""}</span>}
                      </div>
                      <div role="group" aria-label={`${a.name} · כמות`} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <button type="button" className="stp" aria-label="הפחתה" onClick={() => setQ(q - 1)}>−</button>
                        <span className="num" style={{ minWidth: "28px", textAlign: "center", fontWeight: 600, color: "#040308" }}>{q}</span>
                        <button type="button" className="stp" aria-label="הוספה" onClick={() => setQ(q + 1)}>+</button>
                      </div>
                      <span className="num" style={{ minWidth: "72px", textAlign: "left", fontWeight: 600, color: "#040308" }}>{a.price && q ? money(a.price.beforeVat * q, currency) : "—"}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <button type="button" className="btn-back" onClick={prev}>{backLabel}</button>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button type="button" className="btn btn-s" onClick={() => { setPicks({}); go(steps[at + 1]); }}>דלג</button>
                  <button type="button" className="btn btn-p" onClick={() => go(steps[at + 1])}>המשך ‹</button>
                </div>
              </div>
            </div>
          )}

          {step === "details" && (
            <form className="card" onSubmit={(e) => { e.preventDefault(); if (validate()) { keepDetails(form); go("summary"); } }} noValidate style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
              <h2 style={{ font: "600 18px 'Rubik', sans-serif", color: "#040308" }}>פרטי ההזמנה</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", background: "#F3F6FA", borderRadius: "12px", padding: "12px 14px", fontSize: "14px", color: "#0F1B2D" }}>
                <span>אין צורך בחשבון, בכניסה או בקוד. ממלאים את הפרטים, מאשרים ומשלמים. הפרטים משמשים לאישור ההזמנה ולחשבונית. אם כבר יש לך כרטיס לקוח אצלנו, נחבר אליו את ההזמנה בצד שלנו.</span>
                <span style={{ color: "#33373D" }}>יש לך קרדיטים מחבילת שעות? אפשר להיכנס לאזור האישי מהכפתור למעלה, ולהזמין משם.</span>
                <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
                  <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} style={{ width: "18px", height: "18px", accentColor: "#0F1B2D" }} /> לזכור את הפרטים במכשיר הזה, כדי שבפעם הבאה הם יתמלאו לבד
                </label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
                <label className="field">שם פרטי<input className="inp" type="text" autoComplete="given-name" aria-invalid={!!errs.firstName} {...bind("firstName")} /><span style={errStyle}>{errs.firstName}</span></label>
                <label className="field">שם משפחה<input className="inp" type="text" autoComplete="family-name" aria-invalid={!!errs.lastName} {...bind("lastName")} /><span style={errStyle}>{errs.lastName}</span></label>
                <label className="field">טלפון נייד<input className="inp num" type="tel" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="05X-XXXXXXX" aria-invalid={!!errs.phone} {...bind("phone")} style={{ textAlign: "right" }} /><span style={errStyle}>{errs.phone}</span></label>
                <label className="field">מייל<input className="inp" type="email" dir="ltr" autoComplete="email" aria-invalid={!!errs.email} {...bind("email")} style={{ textAlign: "right" }} /><span style={errStyle}>{errs.email}</span></label>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", cursor: "pointer", borderTop: "1px solid #E6E6E1", paddingTop: "16px" }}>
                <input type="checkbox" checked={form.business} onChange={(e) => setForm({ ...form, business: e.target.checked })} style={{ width: "20px", height: "20px", accentColor: "#0F1B2D" }} /> חשבונית על שם עסק
              </label>
              {form.business && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
                  <label className="field">שם החברה<input className="inp" type="text" autoComplete="organization" aria-invalid={!!errs.businessName} {...bind("businessName")} /><span style={errStyle}>{errs.businessName}</span></label>
                  <label className="field">ח״פ / עוסק<input className="inp num" type="text" inputMode="numeric" aria-invalid={!!errs.companyId} {...bind("companyId")} /><span style={errStyle}>{errs.companyId}</span></label>
                  <label className="field">כתובת<input className="inp" type="text" autoComplete="street-address" {...bind("address")} /></label>
                </div>
              )}
              {!form.business && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxWidth: "360px" }}>
                  {!form.noIsraeliId && (
                    <>
                      <label className="field">תעודת זהות<input className="inp num" type="text" inputMode="numeric" aria-describedby="id-help" aria-invalid={!!errs.idNumber} {...bind("idNumber")} /><span style={errStyle}>{errs.idNumber}</span></label>
                      <span id="id-help" style={{ fontSize: "13px", color: "#6B7280" }}>נדרש להפקת חשבונית בתשלום בכרטיס.</span>
                    </>
                  )}
                  {form.noIsraeliId && <p style={{ fontSize: "13px", color: "#7A5300", background: "#FFF4DC", borderRadius: "10px", padding: "10px 12px" }}>בלי תעודת זהות ישראלית, ההזמנה נשלחת להשלמה מול צוות Workies, והתשלום נעשה מולם.</p>}
                  <button type="button" className="btn-t" style={{ alignSelf: "flex-start" }} onClick={() => setForm({ ...form, noIsraeliId: !form.noIsraeliId })}>{form.noIsraeliId ? "יש לי ת״ז ישראלית" : "אין לי ת״ז ישראלית"}</button>
                </div>
              )}
              <label className="field">בקשות מיוחדות (לא חובה)<textarea className="inp" maxLength={1000} placeholder="ציוד, כיבוד, שעת הגעה, נגישות" {...bind("notes")} /></label>
              {Object.keys(errs).length > 0 && <p role="alert" style={{ fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{error?.message && DETAILS.includes(error.field) ? error.message : "חסרים פרטים. השלימו את השדות המסומנים כדי להמשיך."}</p>}
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <button type="button" className="btn-back" onClick={prev}>{backLabel}</button>
                <button type="submit" className="btn btn-p">המשך לסיכום ותשלום ‹</button>
              </div>
            </form>
          )}

          {step === "summary" && (
            <div className="card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
              <h2 style={{ font: "600 18px 'Rubik', sans-serif", color: "#040308" }}>סיכום ותשלום</h2>
              {taken && (
                <div role="alert" style={{ ...alertBox, gap: "10px", padding: "14px 16px" }}>
                  <strong style={{ color: "#9B2C20" }}>המועד נתפס ברגעים האחרונים</strong>
                  <span style={{ fontSize: "14px", color: "#33373D" }}>{taken.loading ? "בודקים מועדים פנויים…" : taken.options.length ? "הפרטים שמילאת נשמרו. בחרו אחד מהמועדים הפנויים הקרובים ונמשיך מכאן:" : "הפרטים שמילאת נשמרו. בחרו מועד אחר ביומן."}</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {taken.options.map((a) => <button key={a.start} type="button" className="chip num" onClick={() => pickSlot({ ...sel, start: clock(a.start), end: clock(a.end) })}>{rng(clock(a.start), clock(a.end))}</button>)}
                    {!taken.loading && <button type="button" className="chip" onClick={() => go("room")}>בחירה ביומן</button>}
                  </div>
                </div>
              )}
              {quote?.payOnline === false && (quote.payOnlineReason?.message || texts?.complexOrderBanner) && (
                <p role="note" style={{ fontSize: "14px", color: "#0F1B2D", background: "#EEF1F5", padding: "10px 14px", borderRadius: "10px" }}>{quote.payOnlineReason?.message || texts.complexOrderBanner}</p>
              )}
              <dl style={{ margin: 0, display: "flex", flexDirection: "column", gap: "10px", fontSize: "15px", opacity: price.isFetching ? 0.6 : 1 }}>
                {shown.map((ln, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><dt style={{ color: "#33373D" }}>{ln.label}</dt><dd className="num" style={{ margin: 0, color: "#040308" }}>{ln.value}</dd></div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", borderTop: "1px solid #E6E6E1", paddingTop: "12px" }}>
                  <dt style={{ fontWeight: 600, color: "#040308" }}>סה״כ לתשלום</dt>
                  <dd className="num" style={{ margin: 0, font: "600 20px 'Rubik', sans-serif", color: "#040308" }}>{shownTotal != null ? money(shownTotal, currency) : "—"}</dd>
                </div>
              </dl>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {!pkg && !couponOpen && <button type="button" className="btn-t" style={{ alignSelf: "flex-start" }} onClick={() => setCouponOpen(true)}>יש לי קוד הנחה</button>}
                {!pkg && couponOpen && (
                  <>
                    <form onSubmit={(e) => { e.preventDefault(); setCoupon(couponText.trim()); }} style={{ display: "flex", gap: "8px", alignItems: "flex-end", flexWrap: "wrap" }}>
                      <label className="field" style={{ flex: "1 1 200px", maxWidth: "280px" }}>קוד הנחה<input className="inp" type="text" dir="ltr" value={couponText} onChange={(e) => setCouponText(e.target.value)} aria-describedby="coupon-msg" style={{ textAlign: "right" }} /></label>
                      <button type="submit" className="btn btn-s" disabled={price.isFetching}>בדיקה</button>
                    </form>
                    {(error?.field === "couponCode" || (coupon && p?.coupon)) && (
                      <span id="coupon-msg" role="status" style={{ fontSize: "13px", color: error?.field === "couponCode" || !p?.coupon?.applied ? "#9B2C20" : "#146C3B" }}>{error?.field === "couponCode" ? error.message : p.coupon.message}</span>
                    )}
                  </>
                )}
              </div>
              <MkPackages plan={plan} currency={currency} pick={pkgPick} onPick={pickPkg} need={units} />
              {pkg && (
                <p role="note" className="num" style={{ fontSize: "14px", color: "#0F1B2D", background: "#EEF1F5", padding: "10px 14px", borderRadius: "10px" }}>
                  {`נשארים לך בחבילה ${qty(left, plan)}, בתוקף לשנה. התשלום על חבילה עוד לא פתוח באתר: ההזמנה והבקשה לחבילה עוברות לצוות Workies, והצוות חוזר אליך עם קישור תשלום על הסכום הזה ופותח לך גישה לאזור האישי.`}
                </p>
              )}
              <div style={{ display: "flex", gap: "14px", alignItems: "flex-start", border: "1px solid #E6E6E1", borderRadius: "12px", padding: "16px", background: "#FCFCFA" }}>
                <span aria-hidden="true" style={{ width: "40px", height: "40px", flex: "none", borderRadius: "10px", background: "#FFF4DC", display: "flex", alignItems: "center", justifyContent: "center" }}>{cardIcon}</span>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <strong style={{ color: "#040308" }}>{toStaff ? "השלמה מול צוות Workies" : "תשלום בכרטיס אשראי"}</strong>
                  <span className="num" style={{ fontSize: "14px" }}>{toStaff ? "ההזמנה נשלחת לצוות, והם חוזרים אליך להשלמה ולתשלום." : "התשלום נעשה בדף התשלום המאובטח של Workies, שנפתח בלחיצה על הכפתור. החשבונית נשלחת למייל אחרי התשלום."}</span>
                </div>
              </div>
              <div id="terms" style={{ border: "1px solid #E6E6E1", borderRadius: "12px", padding: "14px 16px", display: "flex", flexDirection: "column", gap: "10px" }}>
                <strong style={{ fontSize: "15px", color: "#040308" }}>עיקרי התקנון</strong>
                {points.length > 0 && (
                  <ul style={{ margin: 0, listStyle: "disc", paddingInlineStart: "18px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", lineHeight: 1.5 }}>
                    {points.map((l, i) => <li key={i}>{l}</li>)}
                  </ul>
                )}
                {terms.length > 0 && (
                  <button type="button" className="btn-t" style={{ alignSelf: "flex-start" }} aria-expanded={termsOpen} onClick={() => setTermsOpen(!termsOpen)}>{termsOpen ? "סגירת התקנון המלא" : "קרא עוד · התקנון המלא"}</button>
                )}
                {termsOpen && (
                  <div role="region" aria-label="התקנון המלא" tabIndex={0} style={{ maxHeight: "320px", overflowY: "auto", background: "#F7F7F5", borderRadius: "10px", padding: "14px 16px", fontSize: "13px", lineHeight: 1.65, display: "flex", flexDirection: "column", gap: "14px" }}>
                    {shownTerms.map((t) => (
                      <div key={t.termId} style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                        <strong style={{ fontSize: "14px", color: "#040308" }}>{t.title}</strong>
                        {t.version && <span style={{ fontSize: "12px", color: "#6B7280" }}>גרסה {t.version}</span>}
                        <div className="[&_li]:mt-1 [&_ol]:list-decimal [&_ol]:pr-5 [&_ul]:list-disc [&_ul]:pr-5 [&_h2]:font-semibold [&_h3]:font-semibold [&_a]:underline" dangerouslySetInnerHTML={{ __html: safeHtml(t.html) }} />
                      </div>
                    ))}
                  </div>
                )}
                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "14px", cursor: "pointer", lineHeight: 1.5, borderTop: "1px solid #F0F0EC", paddingTop: "10px" }}>
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} style={{ width: "20px", height: "20px", marginTop: "1px", accentColor: "#0F1B2D" }} /> <span>קראתי ואני מאשר/ת את התקנון</span>
                </label>
              </div>
              {error && step === "summary" && error.field !== "couponCode" && !taken && <p role="alert" style={{ fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{error.message}</p>}
              {blocked && !taken && <p role="alert" style={{ fontSize: "14px", color: "#9B2C20", background: "#FDF1EF", padding: "10px 14px", borderRadius: "10px" }}>{quote.reason || "המועד הזה כבר לא פנוי."}</p>}
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                <button type="button" className="btn-back" onClick={prev}>{backLabel}</button>
                <button type="button" className="btn btn-p num" style={{ minWidth: "240px" }} disabled={!accepted || !quote?.available || price.isFetching || !!busy} onClick={() => send(toStaff ? "staff" : "pay")}>
                  {busy === "pay" ? "פותחים את דף התשלום…" : busy === "staff" ? "שולחים לצוות…" : toStaff ? "שליחה לצוות Workies ‹" : `לתשלום ${shownTotal != null ? money(shownTotal, currency) : ""} ‹`}
                </button>
              </div>
            </div>
          )}
        </div>

        {step !== "room" && (
          <aside aria-label="סיכום ההזמנה" className="card" style={{ flex: "1 1 300px", maxWidth: "380px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px", position: "sticky", top: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span aria-hidden="true" style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#0F1B2D", color: "#FFC55A", font: "700 16px 'Rubik', sans-serif", display: "flex", alignItems: "center", justifyContent: "center" }}>W</span>
              <strong style={{ fontSize: "15px", color: "#040308" }}>סיכום ההזמנה</strong>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px" }}>
              <strong style={{ fontSize: "16px", color: "#040308" }}>{space.name}</strong>
              {sel.date && <span className="num">{`${dayShort(sel.date)}.${sel.date.slice(0, 4)}`}</span>}
              <span className="num">{byDay ? `יום שלם · ${rng(space.dayHours?.from || "08:00", space.dayHours?.to || "20:00")}` : `${rng(sel.start, sel.end)} · ${durLabel(dur)}`}</span>
              <span className="num">{people} משתתפים</span>
              {title.trim() && <span>״{title.trim()}״</span>}
              {booker && <span style={{ color: "#6B7280" }}>מזמין/ה: {booker}</span>}
            </div>
            {shown.length > 0 && (
              <div style={{ borderTop: "1px solid #E6E6E1", paddingTop: "12px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                {shown.map((ln, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}><span>{ln.label}</span><span className="num" style={{ color: "#040308" }}>{ln.value}</span></div>)}
              </div>
            )}
            <div style={{ borderTop: "1px solid #E6E6E1", paddingTop: "12px", display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontWeight: 600, color: "#040308" }}>סה״כ</span>
              <strong className="num" style={{ font: "600 20px 'Rubik', sans-serif", color: "#040308" }}>{shownTotal != null ? money(shownTotal, currency) : "—"}</strong>
            </div>
            {contact?.phone
              ? <a href={`tel:${contact.phone}`} style={{ fontSize: "13px" }}>ביטול או שינוי מועד בפנייה לצוות · עד 24 שעות לפני המועד</a>
              : <span style={{ fontSize: "13px", color: "#0F1B2D" }}>ביטול או שינוי מועד בפנייה לצוות · עד 24 שעות לפני המועד</span>}
          </aside>
        )}
      </div>
    </section>
  );
}
