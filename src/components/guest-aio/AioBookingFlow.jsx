import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import AioSpacePage from "@/components/guest-aio/AioSpacePage";
import AioDetailsForm from "@/components/guest-aio/AioDetailsForm";
import AioAddons from "@/components/guest-aio/AioAddons";
import AioSummary from "@/components/guest-aio/AioSummary";
import AioOrderCard from "@/components/guest-aio/AioOrderCard";
import { workies, errorOf, useSpace, usePrice, priceParams, bookBody, savedDetails, keepDetails, toMin, openPayment } from "@/lib/guestAio";

const EMPTY = { firstName: "", lastName: "", phone: "", email: "", idNumber: "", business: false, businessName: "", address: "", companyId: "", noIsraeliId: false, notes: "", remember: false };
const TITLES = { details: "הפרטים שלך", addons: "רוצים להוסיף משהו?", summary: "סיכום ההזמנה" };
// Which screen holds the field the server complained about.
const DETAILS = ["firstName", "lastName", "phone", "email", "taxId", "businessName", "address", "noIsraeliId", "notes"];
const SPACE = ["participants", "title", "start", "end", "date"];
const next = "h-12 w-full rounded-xl text-base font-semibold";

// From the space page to the payment page: space, details, add-ons (when there are any), summary.
export default function AioBookingFlow({ chosen, texts, currency, onBack, onQuote }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState("space");
  const [sel, setSel] = useState({ date: chosen.date, start: chosen.start, end: chosen.end });
  const [people, setPeople] = useState(chosen.people);
  const [title, setTitle] = useState("");
  const [picks, setPicks] = useState({});
  const [coupon, setCoupon] = useState("");
  const [form, setForm] = useState(() => ({ ...EMPTY, ...savedDetails() }));
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const [taken, setTaken] = useState(null);
  const attempt = useRef({});
  // Blocks a second press while a booking request is still on its way (state updates come too late for a fast double click).
  const sending = useRef(false);
  const info = useSpace(chosen.space.spaceId);
  const space = info.data?.space || chosen.space;
  const params = priceParams(space, sel, people, picks, coupon);
  const price = usePrice(params);
  const quote = params && !price.isPlaceholderData ? price.data : null;

  const steps = ["space", "details", ...(info.data?.addons?.length ? ["addons"] : []), "summary"];
  const go = (to, problem = null) => { setStep(to); setError(problem); window.scrollTo({ top: 0 }); };
  const at = steps.indexOf(step);
  const forward = () => go(steps[at + 1]);
  const pickSlot = (s) => { setSel(s); setTaken(null); setError(null); };

  // The same click id is kept only for a repeat of a request that got no answer, so one booking is never made twice.
  // A second press during a request sends nothing; if one slips through it carries the same click id, so AIO opens one booking only.
  const send = async (finish) => {
    if (sending.current) return;
    sending.current = true;
    const body = bookBody(finish, params, title, form, info.data.terms || []);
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
    go(DETAILS.includes(field) ? "details" : SPACE.includes(field) ? "space" : "summary", { ...problem, field });
  };

  const slotTaken = async () => {
    setTaken({ loading: true, options: [] });
    qc.invalidateQueries({ queryKey: ["aio-calendar"] });
    const byDay = space.soldBy === "day";
    const res = await workies("search", {
      date: sel.date, start: byDay ? space.dayHours?.from || "08:00" : sel.start,
      duration: byDay ? 60 : toMin(sel.end) - toMin(sel.start), participants: Number(people),
    });
    const row = res.ok ? res.data.results.find((r) => r.space.spaceId === space.spaceId) : null;
    setTaken({ loading: false, options: byDay ? [] : row?.alternatives || [] });
  };

  if (info.isLoading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (info.error) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5">
        <p role="alert" className="text-destructive">{info.error.message}</p>
        <Button variant="outline" className="mt-4 h-12 rounded-xl px-8 text-base font-semibold" onClick={onBack}>חזרה לתוצאות</Button>
      </div>
    );
  }

  const staffOnly = form.noIsraeliId || quote?.payOnline === false;
  return (
    <>
      <button type="button" onClick={() => (at ? go(steps[at - 1]) : onBack())} className="mb-3 flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowRight className="h-4 w-4" />{at ? "חזרה" : "חזרה לתוצאות"}
      </button>
      {TITLES[step] && <h1 className="mb-5 text-2xl font-extrabold tracking-tight md:text-4xl">{TITLES[step]}</h1>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {step === "space" && (
          <AioSpacePage space={space} texts={texts} sel={sel} onSel={pickSlot} people={people} onPeople={setPeople}
            title={title} onTitle={setTitle} error={error} onQuote={(date) => onQuote(date, people)} />
        )}
        {step === "details" && <AioDetailsForm form={form} onChange={setForm} error={error} onSubmit={() => { keepDetails(form); forward(); }} />}
        {step === "addons" && (
          <div className="min-w-0 space-y-5">
            <AioAddons addons={info.data.addons} picks={picks} onChange={setPicks} currency={currency} />
            <Button onClick={forward} className={`${next} sm:w-auto sm:px-10`}>המשך לסיכום</Button>
          </div>
        )}
        {step === "summary" && (
          <AioSummary texts={texts} terms={info.data.terms || []} quote={quote} fetching={price.isFetching} coupon={coupon} onCoupon={setCoupon}
            accepted={accepted} onAccept={setAccepted} staffOnly={staffOnly} busy={busy} error={error} taken={taken} onSend={send}
            onPickSlot={(start, end) => pickSlot({ ...sel, start, end })} onOtherSlot={() => { setTaken(null); go("space"); }} />
        )}
        <AioOrderCard space={space} sel={sel} people={people} price={price} ready={!!params} texts={texts} currency={currency}
          full={step === "summary"} className={step === "summary" ? "order-first lg:order-last" : ""}>
          {step === "space" && <Button disabled={!quote?.available} onClick={forward} className={next}>המשך לפרטים</Button>}
        </AioOrderCard>
      </div>
    </>
  );
}