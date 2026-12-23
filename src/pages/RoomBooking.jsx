import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { bookingApi, ymd, addDays, weekStart, creditsLabel, ltr, toMin, fromMin } from "@/lib/roomBooking";
import MyBookings from "@/components/room-booking/MyBookings";
import LinkBanner from "@/components/room-booking/LinkBanner";
import CalendarToolbar from "@/components/room-booking/CalendarToolbar";
import CalendarGrid from "@/components/room-booking/CalendarGrid";
import BookingDialog from "@/components/room-booking/BookingDialog";
import BookingDetailDialog from "@/components/room-booking/BookingDetailDialog";
import RoomPreviewDialog from "@/components/room-booking/RoomPreviewDialog";
import CreditsCard from "@/components/room-booking/CreditsCard";
import BuyCreditsDialog from "@/components/room-booking/BuyCreditsDialog";
import ViewAsPicker from "@/components/room-booking/ViewAsPicker";
import AioIdentifyCard from "@/components/room-booking/AioIdentifyCard";
import AioTenantCard from "@/components/room-booking/AioTenantCard";
import { useViewAs } from "@/lib/viewAs";
import BookingEmailsToggle from "@/components/room-booking/BookingEmailsToggle";
import RoomCards from "@/components/room-booking/RoomCards";
import AddToCalendarDialog from "@/components/room-booking/AddToCalendarDialog";

// A customer who has not yet identified against AIO (or linked the account to a customer) does that first:
// until then the page shows only that step, not the calendar, rooms and availability.
function mustIdentifyFirst(d) {
  const { me } = d;
  if (me.kind === "staff" || me.preview) return false;
  const identified = !!d.aio_tenant?.identified;
  if (d.aio) return !identified;
  return !(identified || me.kind === "member");
}

export default function RoomBooking() {
  const qc = useQueryClient();
  const calRef = useRef(null);
  const idRef = useRef(null);
  const [date, setDate] = useState(ymd(new Date()));
  const [view, setView] = useState("day");
  const [weekSpaceId, setWeekSpaceId] = useState(null);
  const [groups, setGroups] = useState(null);
  const [draft, setDraft] = useState(null);
  const [detail, setDetail] = useState(null);
  const [preview, setPreview] = useState(null);
  const [buy, setBuy] = useState(null);
  const [added, setAdded] = useState(null);
  const viewAs = useViewAs();
  const bookTrigger = useLocation().state?.book;
  const handled = useRef(null);
  const selectRef = useRef(null);
  const [checkPay] = useState(() => new URLSearchParams(window.location.search).has("package"));

  const from = view === "week" ? weekStart(date) : date;
  const to = view === "week" ? addDays(from, 6) : date;
  const { data, isLoading, error, isPlaceholderData } = useQuery({
    queryKey: ["room-calendar", from, to, viewAs?.id],
    queryFn: () => bookingApi("calendar", { from, to, check_payments: checkPay || undefined }),
    refetchInterval: 60000,
    // A screen left open in another tab is read again as soon as it is back in view.
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  });
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["room-calendar"] }), qc.invalidateQueries({ queryKey: ["room-history"] })]);
  // After signing out of AIO nothing personal stays on screen: the saved data is dropped and loaded again.
  const signedOut = () => { qc.removeQueries({ queryKey: ["room-history"] }); return qc.resetQueries({ queryKey: ["room-calendar"] }); };
  // The server's answer updates the list and the AIO balance at once, before the reload arrives.
  const patch = (fn) => qc.setQueriesData({ queryKey: ["room-calendar"] }, (d) => (d ? fn(d) : d));
  const applyAio = (balance, add = [], removeId) => patch((d) => ({
    ...d,
    upcoming: [...add, ...d.upcoming.filter((b) => b.id !== removeId)].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)),
    aio_tenant: balance != null && d.aio_tenant?.credits ? { ...d.aio_tenant, credits: { ...d.aio_tenant.credits, available: balance } } : d.aio_tenant,
  }));

  // The "הזמנת חדר" button in the menu: goes to the calendar and opens a new booking at the next free hour.
  useEffect(() => {
    if (!bookTrigger || !data || handled.current === bookTrigger) return;
    handled.current = bookTrigger;
    // Not identified yet: the button leads to the identification step, not to a booking that would be refused.
    if (mustIdentifyFirst(data)) {
      idRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      idRef.current?.querySelector("input")?.focus({ preventScroll: true });
      return;
    }
    calRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    const room = data.spaces.find((s) => s.tenant_self_booking);
    if (!room) return toast({ title: "אין כרגע חדרים פתוחים להזמנה", description: data.aio?.rooms_ok === false ? "רשימת החדרים לא נטענה מ-AIO. נסו שוב בעוד דקה." : undefined });
    bookRoom(room);
  }, [bookTrigger, data]);

  // Opens a new booking for a room at the next round hour (or tomorrow morning after hours).
  function bookRoom(room) {
    const { rules: r, today, now } = data;
    const slot = r.slot_minutes || 30;
    const [h, m] = now.split(":").map(Number);
    let start = Math.ceil((h * 60 + m) / slot) * slot;
    let day = today;
    if (start + 60 > toMin(r.hours_to)) { day = addDays(today, 1); start = toMin(r.hours_from); }
    start = Math.max(start, toMin(r.hours_from));
    setDate(day);
    selectRef.current?.({ space_id: room.id, date: day, start: fromMin(start), end: fromMin(start + 60) });
  }

  if (isLoading) return <div className="flex justify-center py-24"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  if (error) return <p className="py-16 text-center text-destructive" role="alert">{error.message}</p>;

  const { me, spaces, rules } = data;
  const staff = me.kind === "staff";
  const roomsDown = data.aio?.rooms_ok === false;
  // While another day is loading, or when AIO did not answer, the AIO rooms show no free hour at all.
  const aioDown = data.aio?.ok === false && !roomsDown;
  const unverified = isPlaceholderData ? "בודק זמינות…" : aioDown ? "לא ניתן לאמת זמינות" : null;
  // Rooms mapped to AIO: an identified tenant books them straight into the AIO calendar.
  const tenant = data.aio_tenant;
  const showAio = !!data.aio && !me.preview;
  // Team booking is off: staff book only as an identified tenant, straight into AIO.
  const canBook = !!tenant?.identified || (!staff && me.kind === "member");
  const activeGroups = groups || rules.default_groups;
  const weekSpace = spaces.find((s) => s.id === weekSpaceId) || spaces[0];
  const columns = view === "week"
    ? (weekSpace ? Array.from({ length: 7 }, (_, i) => ({ key: addDays(from, i), space: weekSpace, date: addDays(from, i) })) : [])
    : spaces.filter((s) => activeGroups.includes(s.group)).map((s) => ({ key: s.id, space: s, date }));

  if (mustIdentifyFirst(data)) {
    return (
      <div className="booking-theme font-body text-foreground space-y-5" dir="rtl">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold">היומן שלי בוורקיז</h1>
          {me.account && <p className="text-sm text-muted-foreground mt-0.5 truncate">{me.account.name}</p>}
        </div>
        <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-blue-950" aria-label="לפני הזמנת חדר">
          <p className="font-bold">לפני שמזמינים חדר: הזדהות ושיוך למשרד</p>
          <p className="text-sm mt-1">כדי להזמין חדר ישיבות צריך קודם להזדהות מול כרטיס הלקוח והמשרד שלכם. מיד אחרי ההזדהות יוצגו כאן היומן, החדרים והשעות הפנויות, וההזמנות יחויבו בקרדיטים של המשרד.</p>
        </section>
        <div ref={idRef} className="scroll-mt-4">
          {showAio
            ? <AioIdentifyCard expired={tenant?.expired} onDone={refresh} />
            : <LinkBanner me={me} onSent={refresh} />}
        </div>
      </div>
    );
  }

  const showInCalendar = (b) => { setView("day"); setDate(b.date); calRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  // Rooms mapped to AIO are booked only after identification.
  const needsId = (sel) => !me.preview && !tenant?.identified && spaces.find((s) => s.id === sel.space_id)?.aio;
  const policyDown = !staff && !me.preview && data.aio?.policy_ok === false;
  const unverifiedRoom = (sel) => unverified && spaces.find((s) => s.id === sel.space_id)?.aio;
  const select = (sel) => unverifiedRoom(sel) ? toast({ title: "לא ניתן לאמת כרגע את הזמינות מול AIO", description: "אי אפשר להזמין עד שהזמינות תיטען. נסו שוב בעוד דקה." }) : me.preview ? toast({ title: "מצב צפייה כמשתמש הוא לצפייה בלבד", description: "אי אפשר להזמין או לנצל קרדיטים בשם הלקוח." }) : roomsDown ? toast({ title: "רשימת החדרים לא נטענה מ-AIO", description: "אי אפשר להזמין כרגע. נסו שוב בעוד דקה." }) : policyDown && spaces.find((s) => s.id === sel.space_id)?.aio ? toast({ title: "כללי ההזמנה לא נטענו מ-AIO", description: "אי אפשר להזמין כרגע. נסו שוב בעוד דקה." }) : needsId(sel) ? toast({ title: "כדי להזמין חדר ישיבות צריך להזדהות קודם", description: "ההזדהות נמצאת בראש העמוד." }) : canBook ? setDraft(sel) : toast({ title: "כדי להזמין צריך להזדהות או לשייך את החשבון ללקוח", description: "אפשר לעשות את זה בראש העמוד." });
  selectRef.current = select;
  // In customer view nothing is saved: the toast shows what the customer would have seen.
  const notify = (res, title, description) => toast(res.preview
    ? { title: "תצוגת לקוח · לא נשמר", description: `הלקוח היה רואה: ${title}${description ? ` · ${description}` : ""}, ומקבל מייל עדכון.` }
    : { title, description });
  const done = (res) => {
    setDraft(null);
    if (res.aio) applyAio(res.balance, res.created?.map((b) => ({ ...b, aio: true, unit: "hour", status: "confirmed", payment_method: "credits" })));
    refresh();
    const balance = res.balance != null ? `יתרה ב-AIO: ${ltr(res.balance)}` : "";
    if (res.booking) return notify(res, res.aio ? "ההזמנה עודכנה ביומן AIO" : "השינויים נשמרו", balance || undefined);
    const credits = res.created.reduce((s, b) => s + b.credits, 0);
    if (res.aio && !res.preview && res.created.length === 1) setAdded(res.created[0]);
    if (res.aio) return notify(res, `ההזמנה נכתבה ביומן AIO · ${res.created[0].booking_number}`, [credits ? `ירדו ${creditsLabel(credits)}` : "", balance].filter(Boolean).join(" · ") || undefined);
    notify(res,
      res.created.length > 1 ? `נוצרו ${res.created.length} הזמנות ונכנסו ליומן` : res.preview ? "ההזמנה נוצרה ונכנסה ליומן" : `ההזמנה נוצרה ונכנסה ליומן · ${res.created[0].booking_number}`,
      [credits ? `ירדו ${creditsLabel(credits)}` : "", res.skipped.length ? `${res.skipped.length} מופעים דולגו` : ""].filter(Boolean).join(" · ") || undefined);
  };
  const changed = (res) => {
    if (res.aio) applyAio(res.balance, [], detail?.id);
    setDetail(null);
    refresh();
    notify(res, res.already ? "ההזמנה כבר בוטלה" : res.cancelled > 1 ? `${res.cancelled} הזמנות בוטלו` : res.aio ? "ההזמנה בוטלה ביומן AIO" : "ההזמנה בוטלה",
      [res.credits ? `${creditsLabel(res.credits)} חזרו ליתרה` : res.aio && res.credits === 0 ? "לא הוחזרו קרדיטים" : res.aio ? "סכום ההחזר עדיין לא ידוע. היתרה רועננה, בדקו אותה למעלה." : "", res.balance != null ? `יתרה ב-AIO: ${ltr(res.balance)}` : ""].filter(Boolean).join(" · ") || undefined);
  };

  return (
    <div className="booking-theme font-body text-foreground space-y-5" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold">{staff ? "יומן החדרים" : "היומן שלי בוורקיז"}</h1>
          {!tenant?.identified && me.account && <p className="text-sm text-muted-foreground mt-0.5 truncate">{me.account.name}</p>}
        </div>
        {staff && (
          <Button asChild variant="outline" size="icon" className="h-11 w-11 shrink-0" title="ניהול הזמנות חללים">
            <Link to="/room-booking/manage" aria-label="ניהול הזמנות חללים"><Settings /></Link>
          </Button>
        )}
      </div>

      {staff && <ViewAsPicker customers={data.customers} />}
      {/* Where rooms are booked through AIO, the AIO identification is the only sign-in area. */}
      {!canBook && !showAio && <LinkBanner me={me} onSent={refresh} />}
      {showAio && (tenant?.identified
        ? <AioTenantCard tenant={tenant} onEnd={signedOut} />
        : <AioIdentifyCard expired={tenant?.expired} onDone={refresh} />)}
      {me.account && !tenant?.identified && <CreditsCard account={me.account} onBuy={() => setBuy({})} />}
      {(!staff || tenant?.identified) && !me.preview && !roomsDown && <RoomCards spaces={spaces} onBook={bookRoom} />}
      <MyBookings data={data} onShow={showInCalendar} onOpen={setDetail} />
      {!me.preview && !showAio && <BookingEmailsToggle />}

      <section ref={calRef} className="rounded-2xl bg-card border border-border overflow-hidden scroll-mt-4" aria-label="יומן החדרים">
        <CalendarToolbar
          data={data} date={date} setDate={setDate} view={view} setView={setView}
          groups={activeGroups} setGroups={setGroups} weekSpace={weekSpace} setWeekSpaceId={setWeekSpaceId} onPreview={setPreview}
        />
        {roomsDown && (
          <p role="alert" className="border-t border-border bg-destructive/10 px-4 py-3 text-sm text-destructive">
            החיבור ל-AIO לא זמין כרגע, ולכן רשימת החדרים והזמינות לא מוצגות וההזמנה חסומה. נסו לרענן בעוד דקה.
          </p>
        )}
        {policyDown && !roomsDown && (
          <p role="alert" className="border-t border-border bg-destructive/10 px-4 py-3 text-sm text-destructive">
            כללי ההזמנה (טווח תאריכים, שעות ומשך) לא נטענו מ-AIO, ולכן ההזמנה חסומה זמנית. נסו לרענן בעוד דקה.
          </p>
        )}
        {aioDown && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <p>לא ניתן לאמת כרגע את הזמינות מול AIO, ולכן השעות בחדרים לא מוצגות כפנויות וההזמנה חסומה. היומן מנסה שוב כל דקה.</p>
            <Button type="button" variant="outline" size="sm" className="h-9" onClick={refresh}>לנסות שוב</Button>
          </div>
        )}
        {columns.length
          ? <CalendarGrid columns={columns} data={data} weekly={view === "week"} onSelect={select} onOpen={setDetail} onPreview={setPreview} unverified={unverified} />
          : <p className="p-8 text-center text-sm text-muted-foreground">לא נבחרו חללים להצגה.</p>}
        <p className="p-4 text-xs text-muted-foreground border-t border-border">
          לחיצה על משבצת פנויה פותחת הזמנה של שעה. לסימון טווח: גוררים כלפי מטה, ובטלפון לוחצים לחיצה קצרה־ארוכה ומחליקים את האצבע. הזמנות של אחרים מוצגות כ״תפוס״ בלי פרטים.
        </p>
      </section>

      {draft && <BookingDialog draft={draft} data={data} onClose={() => setDraft(null)} onDone={done} onStale={refresh} onBuy={(s) => { setDraft(null); setBuy({ shortage: s }); }} />}
      {added && <AddToCalendarDialog booking={added} onClose={() => setAdded(null)} />}
      {buy && <BuyCreditsDialog data={data} shortage={buy.shortage} onClose={() => setBuy(null)} />}
      {detail && (
        <BookingDetailDialog
          booking={detail} data={data} onClose={() => setDetail(null)} onChanged={changed} onStale={refresh}
          onEdit={(b) => { setDetail(null); setDraft({ booking: b, space_id: b.space_id, date: b.date, start: b.start, end: b.end }); }}
        />
      )}
      {preview && <RoomPreviewDialog space={preview} onClose={() => setPreview(null)} onWeek={(s) => { setPreview(null); setWeekSpaceId(s.id); setView("week"); }} />}
    </div>
  );
}