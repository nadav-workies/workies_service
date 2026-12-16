import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Check, X, Loader2, CalendarDays, Clock, MapPin } from "lucide-react";
import { RSVP } from "@/lib/rsvp";
import WazeIcon from "@/components/landing/WazeIcon";
import { WAZE_URL, calendarLinks } from "@/lib/eventCalendar";
import { markCalendar } from "@/lib/claudeEvent";

// Public RSVP page opened from the personal link a representative copied or emailed.
export default function EventRsvp() {
  const params = new URLSearchParams(window.location.search);
  const campaign = params.get("c");
  const token = params.get("t");
  const [info, setInfo] = useState(null);
  const [state, setState] = useState("loading");
  const [saving, setSaving] = useState("");

  useEffect(() => {
    document.title = "אישור הגעה | Workies";
    base44.functions.invoke("eventRsvp", { action: "get", campaign, token })
      .then(({ data }) => { setInfo(data); setState("ready"); })
      .catch(() => setState("invalid"));
  }, []);

  async function answer(choice) {
    setSaving(choice);
    try {
      await base44.functions.invoke("eventRsvp", { action: "respond", campaign, token, choice });
      setInfo(i => ({ ...i, rsvp_status: choice }));
    } catch { setState("error"); }
    finally { setSaving(""); }
  }

  // Moves someone who waits for the first date to the second one.
  async function switchDate() {
    setSaving("switch");
    try {
      await base44.functions.invoke("eventRsvp", { action: "switch", campaign, token });
      const { data } = await base44.functions.invoke("eventRsvp", { action: "get", campaign, token });
      setInfo(data);
    } catch { setInfo(i => ({ ...i, offer: null, offerGone: true })); }
    finally { setSaving(""); }
  }

  const cal = info?.calendar ? calendarLinks(info.calendar, campaign) : null;
  const saved = () => { markCalendar(campaign, token); setInfo(i => ({ ...i, calendar_saved: true })); };

  return <main dir="rtl" lang="he" className="min-h-screen flex items-center justify-center bg-background p-4 font-body">
    <section className="w-full max-w-md rounded-2xl border bg-card p-8 space-y-6 shadow-sm">
      <p className="text-lg font-black tracking-wide text-primary text-center">WORKIES</p>
      {state === "loading" && <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" aria-label="טוענים" />}
      {state === "invalid" && <div className="text-center space-y-2"><h1 className="text-xl font-bold">הקישור אינו תקין</h1><p className="text-sm text-muted-foreground">ייתכן שהקישור הועתק באופן חלקי. אפשר לפנות אלינו ונשמח לעזור.</p></div>}
      {state === "error" && <div className="text-center space-y-3"><h1 className="text-xl font-bold">התשובה לא נשמרה</h1><Button className="w-full" onClick={() => setState("ready")}>לנסות שוב</Button></div>}
      {state === "ready" && info && <>
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold">{info.waitlisted ? "אתם ברשימת ההמתנה" : info.first_name ? `${info.first_name}, מגיעים?` : "מגיעים?"}</h1>
          <p className="text-muted-foreground">{info.event_name}</p>
        </div>
        <div className="rounded-xl bg-primary/10 p-4 space-y-2 text-sm">
          {info.event_date && <p className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-primary" />{info.event_date}</p>}
          {info.event_time && <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary" />{info.event_time}</p>}
          {info.event_location && <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" />{info.event_location}</p>}
        </div>
        {info.waitlisted && info.offer && info.rsvp_status !== "not_attending" && <div className="space-y-3 rounded-xl border-2 border-primary p-4 text-center">
          <p className="font-bold">נפתח מועד נוסף: {info.offer.date}, {info.offer.time}</p>
          <Button className="h-12 w-full text-base" disabled={!!saving} onClick={switchDate}>{saving === "switch" ? <Loader2 className="w-4 h-4 animate-spin" /> : "לעבור למועד הנוסף"}</Button>
        </div>}
        {info.waitlisted && <div className="space-y-4 text-center">
          {info.offerGone && <p role="alert" className="text-sm font-bold">המעבר לא הושלם. ייתכן שגם המועד הנוסף התמלא. נשארתם ברשימת ההמתנה.</p>}
          <p className="text-sm">{info.rsvp_status === "not_attending" ? "הסרנו אתכם מרשימת ההמתנה." : "אם יתפנה מקום, נתקשר אליכם ונשלח אישור הרשמה במייל."}</p>
          {info.rsvp_status !== "not_attending" && <Button variant="outline" className="h-12 w-full" disabled={!!saving} onClick={() => answer("not_attending")}>להסיר אותי מהרשימה</Button>}
        </div>}
        {!info.waitlisted && <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => answer("attending")} disabled={!!saving} variant={info.rsvp_status === "attending" ? "default" : "outline"} className="h-12 gap-2 text-base">{saving === "attending" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}{RSVP.attending}</Button>
          <Button onClick={() => answer("not_attending")} disabled={!!saving} variant={info.rsvp_status === "not_attending" ? "secondary" : "outline"} className="h-12 gap-2 text-base">{saving === "not_attending" ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}{RSVP.not_attending}</Button>
        </div>}
        {info.calendar && info.rsvp_status !== "not_attending" && <div className="space-y-3 border-t pt-5">
          <p className="text-center font-bold">{info.calendar_saved ? "האירוע סומן כשמור ביומן" : "שומרים ביומן"}</p>
          <Button asChild className="h-12 w-full text-base"><a {...cal.main} onClick={saved}>הוספה ליומן</a></Button>
          <p className="text-center text-sm"><a {...cal.other} onClick={saved} className="inline-block py-1 underline text-muted-foreground">{cal.otherLabel}</a></p>
          <Button asChild className="h-12 w-full gap-2 bg-[#33CCFF] text-black hover:bg-[#6FDBFF]"><a href={WAZE_URL} target="_blank" rel="noopener noreferrer"><WazeIcon className="w-6 h-6" />ניווט עם Waze</a></Button>
        </div>}
        {info.rsvp_status && !info.waitlisted && <p role="status" className="text-center text-sm">{info.rsvp_status === "attending" ? "תודה! רשמנו שמגיעים. מחכים לראות אותך." : "תודה שעדכנת. נשמח לראות אותך באירוע הבא."}<br /><span className="text-muted-foreground">אפשר לשנות את התשובה בכל עת.</span></p>}
      </>}
    </section>
  </main>;
}