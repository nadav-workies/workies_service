import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { bookingApi, ymd, addDays, weekStart, creditsLabel } from "@/lib/roomBooking";
import BookingStats from "@/components/room-booking/BookingStats";
import MyBookings from "@/components/room-booking/MyBookings";
import LinkBanner from "@/components/room-booking/LinkBanner";
import CalendarToolbar from "@/components/room-booking/CalendarToolbar";
import CalendarGrid from "@/components/room-booking/CalendarGrid";
import BookingDialog from "@/components/room-booking/BookingDialog";
import BookingDetailDialog from "@/components/room-booking/BookingDetailDialog";
import RoomPreviewDialog from "@/components/room-booking/RoomPreviewDialog";

export default function RoomBooking() {
  const qc = useQueryClient();
  const calRef = useRef(null);
  const [date, setDate] = useState(ymd(new Date()));
  const [view, setView] = useState("day");
  const [weekSpaceId, setWeekSpaceId] = useState(null);
  const [groups, setGroups] = useState(null);
  const [draft, setDraft] = useState(null);
  const [detail, setDetail] = useState(null);
  const [preview, setPreview] = useState(null);

  const from = view === "week" ? weekStart(date) : date;
  const to = view === "week" ? addDays(from, 6) : date;
  const { data, isLoading, error } = useQuery({
    queryKey: ["room-calendar", from, to],
    queryFn: () => bookingApi("calendar", { from, to }),
    refetchInterval: 60000,
    placeholderData: keepPreviousData,
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["room-calendar"] }); qc.invalidateQueries({ queryKey: ["room-history"] }); };

  if (isLoading) return <div className="flex justify-center py-24"><div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" /></div>;
  if (error) return <p className="py-16 text-center text-destructive" role="alert">{error.message}</p>;

  const { me, spaces, rules } = data;
  const staff = me.kind === "staff";
  const canBook = staff || me.kind === "member";
  const activeGroups = groups || rules.default_groups;
  const weekSpace = spaces.find((s) => s.id === weekSpaceId) || spaces[0];
  const columns = view === "week"
    ? (weekSpace ? Array.from({ length: 7 }, (_, i) => ({ key: addDays(from, i), space: weekSpace, date: addDays(from, i) })) : [])
    : spaces.filter((s) => activeGroups.includes(s.group)).map((s) => ({ key: s.id, space: s, date }));

  const showInCalendar = (b) => { setView("day"); setDate(b.date); calRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const select = (sel) => canBook ? setDraft(sel) : toast({ title: "כדי להזמין צריך לשייך את החשבון ללקוח", description: "אפשר לשלוח בקשת שיוך בראש העמוד." });
  const done = (res) => {
    setDraft(null);
    refresh();
    if (res.booking) return toast({ title: "השינויים נשמרו" });
    const credits = res.created.reduce((s, b) => s + b.credits, 0);
    toast({
      title: res.created.length > 1 ? `נוצרו ${res.created.length} הזמנות ונכנסו ליומן` : `ההזמנה נוצרה ונכנסה ליומן · ${res.created[0].booking_number}`,
      description: [credits ? `ירדו ${creditsLabel(credits)}` : "", res.skipped.length ? `${res.skipped.length} מופעים דולגו` : ""].filter(Boolean).join(" · ") || undefined,
    });
  };
  const changed = (res) => {
    setDetail(null);
    refresh();
    toast({ title: res.cancelled > 1 ? `${res.cancelled} הזמנות בוטלו` : "ההזמנה בוטלה", description: res.credits ? `${creditsLabel(res.credits)} חזרו ליתרה` : undefined });
  };

  return (
    <div className="booking-theme font-body text-foreground space-y-5" dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{staff ? "יומן החדרים" : "היומן שלי בוורקיז"}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            רואים מה פנוי בכל החדרים, מסמנים שעות ביומן ומזמינים{me.account ? ` על חשבון הקרדיטים של ${me.account.name}` : ""}. לחיצה על תמונת החדר מציגה אותו.
          </p>
        </div>
        {staff && <Button asChild variant="outline" className="h-11"><Link to="/room-booking/manage"><Settings />ניהול הזמנות חללים</Link></Button>}
      </div>

      {!canBook && <LinkBanner me={me} onSent={refresh} />}
      <BookingStats data={data} />
      <MyBookings data={data} onShow={showInCalendar} onOpen={setDetail} />

      <section ref={calRef} className="rounded-2xl bg-card border border-border overflow-hidden scroll-mt-4" aria-label="יומן החדרים">
        <CalendarToolbar
          data={data} date={date} setDate={setDate} view={view} setView={setView}
          groups={activeGroups} setGroups={setGroups} weekSpace={weekSpace} setWeekSpaceId={setWeekSpaceId} onPreview={setPreview}
        />
        {columns.length
          ? <CalendarGrid columns={columns} data={data} weekly={view === "week"} onSelect={select} onOpen={setDetail} onPreview={setPreview} />
          : <p className="p-8 text-center text-sm text-muted-foreground">לא נבחרו חללים להצגה.</p>}
        <p className="p-4 text-xs text-muted-foreground border-t border-border">
          לחיצה על משבצת פנויה פותחת הזמנה של שעה. גרירה כלפי מטה מסמנת טווח ארוך יותר. הזמנות של אחרים מוצגות כ״תפוס״ בלי פרטים.
        </p>
      </section>

      {draft && <BookingDialog draft={draft} data={data} onClose={() => setDraft(null)} onDone={done} />}
      {detail && (
        <BookingDetailDialog
          booking={detail} data={data} onClose={() => setDetail(null)} onChanged={changed}
          onEdit={(b) => { setDetail(null); setDraft({ booking: b, space_id: b.space_id, date: b.date, start: b.start, end: b.end }); }}
        />
      )}
      {preview && <RoomPreviewDialog space={preview} onClose={() => setPreview(null)} onWeek={(s) => { setPreview(null); setWeekSpaceId(s.id); setView("week"); }} />}
    </div>
  );
}