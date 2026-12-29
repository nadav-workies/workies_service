import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useViewAs } from "@/lib/viewAs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import ShortageNotice from "@/components/room-booking/ShortageNotice";
import AioShortageNotice from "@/components/room-booking/AioShortageNotice";
import { AIO_STALE, AIO_RETRY, FIELD, bookingApi, timeOptions, toMin, durationLabel, creditsLabel, longDayLabel, WEEKDAYS, parseYmd, addDays, timeRange, changeDeadline } from "@/lib/roomBooking";
import CancelPolicyNotice from "@/components/room-booking/CancelPolicyNotice";
import RoomGallery from "@/components/room-booking/RoomGallery";

const Row = ({ label, id, children }) => (
  <div className="space-y-1.5"><label htmlFor={id} className="text-sm font-medium">{label}</label>{children}</div>
);

// New booking or edit of an existing one. The server re-checks every rule on save.
export default function BookingDialog({ draft, data, onClose, onDone, onBuy, onStale }) {
  const editing = draft.booking;
  const { me, rules } = data;
  const staff = me.kind === "staff";
  const tenant = data.aio_tenant;
  // One key per attempt: the same key is sent again after a temporary failure, so AIO never books twice.
  const idem = useRef(crypto.randomUUID());
  const [f, setF] = useState({
    space_id: draft.space_id, date: draft.date, start: draft.start, end: draft.end,
    title: editing?.title || "", notes: editing?.notes || "", account_id: editing ? editing.account_id || "" : me.account?.id || "", repeat: "none", count: 4, skip: true,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [short, setShort] = useState(null);
  const [aioShort, setAioShort] = useState(null);
  const set = (patch) => { setF((p) => ({ ...p, ...patch })); setError(""); setShort(null); setAioShort(null); idem.current = crypto.randomUUID(); };

  const spaces = data.spaces.filter((s) => (staff || (s.tenant_self_booking && s.booking_mode !== "quote_only")) && (!editing?.aio || s.aio));
  const space = data.spaces.find((s) => s.id === f.space_id);
  const viaAio = editing ? !!editing.aio : !!tenant?.identified && !!space.aio;
  const isDay = space.booking_unit === "day";
  const dayHours = space.aio ? data.aio?.hours?.[f.date] : null;
  const dayClosed = space.aio && !!data.aio?.closed?.includes(f.date) && !(editing && f.date === editing.date && f.start === editing.start && f.end === editing.end && f.space_id === editing.space_id);
  const policyDown = space.aio && !staff && data.aio?.policy_ok === false;
  // Changing only the subject keeps the booking where it is, so the booking rules do not apply to it.
  const unmoved = !!editing && f.space_id === editing.space_id && f.date === editing.date && f.start === editing.start && f.end === editing.end;
  const baseTimes = timeOptions(rules, dayHours);
  const times = unmoved && space.aio ? [...new Set([...baseTimes, f.start, f.end])].sort() : baseTimes;
  const tooLong = space.aio && !staff && !isDay && !unmoved && toMin(f.end) - toMin(f.start) > rules.max_consecutive_hours * 60;
  const offGrid = space.aio && !isDay && !dayClosed && !unmoved && (!baseTimes.includes(f.start) || !baseTimes.includes(f.end));
  const validTime = isDay || (toMin(f.end) > toMin(f.start) && !tooLong && !offGrid);
  const account = staff ? (editing ? editing.account_id : f.account_id) : me.account;
  const hours = validTime && !isDay ? (toMin(f.end) - toMin(f.start)) / 60 : 0;
  const credits = account && space.credits_eligible ? (isDay ? space.credit_rate : Math.round(hours * space.credit_rate * 100) / 100) : 0;
  // Recurring bookings are not supported in the portal: every room is booked in AIO.
  const canRepeat = false;
  const series = canRepeat && f.repeat === "weekly";
  const sameMonth = f.date.slice(0, 7) === data.today.slice(0, 7);

  let pay = "הזמנת צוות, ללא חיוב";
  if (credits > 0) {
    pay = `${isDay ? "יום שלם" : durationLabel(f.start, f.end)} · ${creditsLabel(credits)}${series ? " לכל מופע" : ""}`;
    if (!staff && !series && !editing && sameMonth) pay += ` · זמינים ${me.account.available} ← אחרי ${Math.round((me.account.available - credits) * 100) / 100}`;
    else if (!staff) pay += " · ינוכו מההקצאה של חודש המופע";
  } else if (account) pay = "ההזמנה תירשם לחיוב בחשבונית ללקוח";
  let aioLow = false;
  if (viaAio) {
    // The cost comes from the rate AIO charges for this room.
    const aioCredits = validTime && space.aio_rate != null ? Math.round(hours * space.aio_rate * 100) / 100 : null;
    const avail = tenant?.credits?.available;
    pay = [
      validTime && durationLabel(f.start, f.end),
      aioCredits != null ? creditsLabel(aioCredits) : "העלות תחושב ב-AIO בעת האישור",
      avail != null && (aioCredits != null ? `זמינים ${avail} ← צפוי אחרי ${editing ? "השינוי" : "ההזמנה"}: ${Math.round((avail + (editing?.credits || 0) - aioCredits) * 100) / 100}` : `זמינים ${avail}`),
    ].filter(Boolean).join(" · ");
    if (avail != null && aioCredits != null && avail + (editing?.credits || 0) - aioCredits < 0) { pay += " · אין מספיק קרדיטים"; aioLow = true; }
  }
  const deadline = !staff && !isDay && validTime ? changeDeadline(rules, f.date, f.start, data.today, data.now) : null;

  // Before saving, the chosen day is read again and the whole range is checked against every taken hour.
  const viewAs = useViewAs();
  const day = useQuery({
    queryKey: ["room-day-check", f.date, viewAs?.id],
    queryFn: () => bookingApi("calendar", { from: f.date, to: f.date }),
    staleTime: 0,
  });
  const nid = (x) => String(x ?? "").replace(/^b_/, "");
  // The booking being changed never clashes with itself, nor with the rooms it blocks.
  const ownBlock = (e) => !!editing && (
    e.booking?.id === editing.id || String(e.key || "").startsWith(`${editing.id}:`)
    || (e.aio_booking_id && nid(e.aio_booking_id) === nid(editing.id))
    || (e.mine && e.date === editing.date && e.start === editing.start && e.end === editing.end && e.space_id === editing.space_id)
  );
  const [rangeFrom, rangeTo] = isDay ? [0, 24 * 60] : [toMin(f.start), toMin(f.end)];
  const clash = !unmoved && validTime && !!day.data && (day.data.busy || []).some((e) =>
    e.space_id === f.space_id && e.date === f.date && !ownBlock(e) && toMin(e.start) < rangeTo && toMin(e.end) > rangeFrom);
  // For a room booked in AIO, nothing is sent while its availability cannot be verified.
  const checking = !unmoved && day.isLoading;
  const unverified = !unmoved && space.aio && (!!day.error || day.data?.aio?.ok === false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    if (saving) return;
    const payload = { space_id: f.space_id, date: f.date, start: f.start, end: f.end, title: f.title, notes: f.notes, idem: idem.current, ...(editing && viaAio ? { subject: f.title } : {}) };
    try {
      const res = editing
        ? await bookingApi("update", { id: editing.id, ...payload })
        : await bookingApi("create", { ...payload, repeat: series ? { type: "weekly", count: Number(f.count), skip_busy: f.skip } : undefined });
      onDone(res);
    } catch (err) {
      if (err.code === "INSUFFICIENT_CREDITS" && err.details) setShort(err.details);
      else if (err.code === "INSUFFICIENT_CREDITS" && viaAio && !staff) setAioShort(err.message || "אין מספיק קרדיטים להזמנה הזו.");
      else setError(err.message);
      if (err.code && !AIO_RETRY.includes(err.code)) idem.current = crypto.randomUUID();
      if (AIO_STALE.includes(err.code)) { onStale?.(); day.refetch(); }
    }
    finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="booking-theme max-w-lg max-h-[92dvh] overflow-y-auto" dir="rtl">
        <DialogHeader className="text-start">
          <DialogTitle>{editing ? "עריכת הזמנה" : "הזמנה חדשה"}</DialogTitle>
          <DialogDescription>{viaAio ? `${tenant?.company || "לקוח מזוהה"} · הזמנה ביומן AIO` : me.account ? `${me.account.name} · ${me.name}` : "הזמנה מטעם הצוות"}</DialogDescription>
        </DialogHeader>
        <RoomGallery key={space.id} space={space} />
        <form onSubmit={submit} className="space-y-4">
          <Row label="חדר" id="rb-space">
            <select id="rb-space" className={FIELD} value={f.space_id} onChange={(e) => set({ space_id: e.target.value })}>
              {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}{s.capacity ? ` · עד ${s.capacity}` : ""}</option>)}
            </select>
          </Row>
          <Row label="תאריך" id="rb-date">
            <input id="rb-date" type="date" required className={FIELD} value={f.date} min={staff ? undefined : data.today} max={staff ? undefined : rules.last_bookable_date || addDays(data.today, rules.max_advance_days)} onChange={(e) => e.target.value && set({ date: e.target.value })} />
          </Row>
          {isDay ? <p className="text-sm text-muted-foreground">החלל הזה מוזמן ליום שלם, {timeRange(rules.hours_from, rules.hours_to)}.</p> : (
            <div className="grid grid-cols-2 gap-3">
              <Row label="התחלה" id="rb-start">
                <select id="rb-start" className={FIELD} value={f.start} onChange={(e) => set({ start: e.target.value })}>
                  {times.slice(0, -1).map((t) => <option key={t}>{t}</option>)}
                </select>
              </Row>
              <Row label="סיום" id="rb-end">
                <select id="rb-end" className={FIELD} value={f.end} onChange={(e) => set({ end: e.target.value })}>
                  {times.slice(1).map((t) => <option key={t}>{t}</option>)}
                </select>
              </Row>
            </div>
          )}
          {canRepeat && (
            <div className="space-y-3">
              <Row label="חזרתיות" id="rb-repeat">
                <select id="rb-repeat" className={FIELD} value={f.repeat} onChange={(e) => set({ repeat: e.target.value })}>
                  <option value="none">ללא</option>
                  <option value="weekly">כל שבוע ביום {WEEKDAYS[parseYmd(f.date).getDay()]}</option>
                </select>
              </Row>
              {series && (
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-sm">מספר מופעים
                    <input type="number" min={2} max={12} value={f.count} onChange={(e) => set({ count: e.target.value })} className={`${FIELD} w-20`} />
                  </label>
                  <label className="flex items-center gap-2 text-sm min-h-11">
                    <input type="checkbox" checked={f.skip} onChange={(e) => set({ skip: e.target.checked })} className="w-5 h-5 accent-current" />
                    לדלג על מופעים תפוסים
                  </label>
                </div>
              )}
            </div>
          )}
          <Row label="נושא (לא חובה)" id="rb-title">
            <input id="rb-title" className={FIELD} maxLength={viaAio ? 200 : 120} value={f.title} onChange={(e) => set({ title: e.target.value })} />
          </Row>
          {!viaAio && (
            <Row label="הערות (לא חובה)" id="rb-notes">
              <textarea id="rb-notes" rows={2} maxLength={1000} className={`${FIELD} h-auto py-2`} value={f.notes} onChange={(e) => set({ notes: e.target.value })} />
            </Row>
          )}
          <div className="rounded-xl bg-accent p-3 text-sm space-y-1" aria-live="polite">
            <p className="font-semibold">{longDayLabel(f.date)}{isDay ? "" : ` · ${timeRange(f.start, f.end)}`}</p>
            <p>{pay}</p>
            {!staff && !viaAio && space.booking_mode === "approval" && <p>ההזמנה תישלח לאישור הצוות.</p>}
            {rules.customer_note && <p className="text-muted-foreground">{rules.customer_note}</p>}
          </div>
          {deadline && <CancelPolicyNotice deadline={deadline} rules={rules} />}
          {policyDown && <p className="text-sm text-destructive font-medium" role="alert">כללי ההזמנה לא נטענו מ-AIO, ולכן אי אפשר להזמין כרגע. נסו שוב בעוד דקה.</p>}
          {dayClosed && !staff && <p className="text-sm text-destructive" role="alert">אי אפשר להזמין בפורטל ביום הזה.</p>}
          {!dayClosed && tooLong && <p className="text-sm text-destructive" role="alert">אפשר להזמין עד {rules.max_consecutive_hours} שעות ברצף.</p>}
          {!dayClosed && !tooLong && offGrid && <p className="text-sm text-destructive" role="alert">שעות ההזמנה ביום הזה: {timeRange(baseTimes[0], baseTimes[baseTimes.length - 1])}. בחרו שעות בטווח.</p>}
          {!tooLong && !offGrid && !isDay && toMin(f.end) <= toMin(f.start) && <p className="text-sm text-destructive" role="alert">שעת הסיום צריכה להיות אחרי שעת ההתחלה.</p>}
          {checking && <p className="text-sm text-muted-foreground" aria-live="polite">בודק שהשעות עדיין פנויות…</p>}
          {!checking && unverified && <p className="text-sm text-destructive font-medium" role="alert">לא ניתן לאמת כרגע את הזמינות מול AIO, ולכן אי אפשר לשלוח את ההזמנה. נסו שוב בעוד דקה.</p>}
          {!checking && !unverified && clash && <p className="text-sm text-destructive font-medium" role="alert">חלק מהשעות שבחרתם כבר תפוסות בחדר הזה. בחרו שעות אחרות או חדר אחר.</p>}
          {error && <p className="text-sm text-destructive font-medium" role="alert">{error}</p>}
          {short && <ShortageNotice s={short} onBuy={() => onBuy(short)} />}
          {viaAio && !staff && !editing && (aioShort || aioLow) && <AioShortageNotice message={aioShort} />}
          <Button type="submit" className="w-full h-12 text-base" disabled={saving || !validTime || policyDown || (dayClosed && !staff) || checking || unverified || clash}>
            {saving ? "שומר…" : editing ? "שמירת השינויים" : series ? `צור סדרה של ${f.count} הזמנות` : `צור הזמנה ב${space.name}`}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}