import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";

const call = async (payload) => (await base44.functions.invoke("bookingEmails", payload)).data;

// Opened from the link in a booking email: mute or resume room booking update emails.
export default function BookingEmails() {
  const token = new URLSearchParams(window.location.search).get("t") || "";
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "עדכוני הזמנות במייל | Workies";
    if (!token) { setError("הקישור אינו תקין"); return; }
    call({ token }).then(setState).catch(() => setError("הקישור אינו תקין"));
  }, []);

  const toggle = async () => {
    setBusy(true);
    try { setState(await call({ token, action: "set", muted: !state.muted })); }
    catch { setError("השינוי לא נשמר. נסו שוב."); }
    finally { setBusy(false); }
  };

  return (
    <main dir="rtl" lang="he" className="booking-theme flex min-h-screen items-center justify-center bg-background p-4 font-body">
      <section className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-8 text-center">
        <p className="text-lg font-black tracking-wide">WORKIES</p>
        {!state && !error && <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label="טוען" />}
        {error && <><h1 className="text-xl font-bold">{error}</h1><p className="text-sm text-muted-foreground">אפשר לשנות את ההגדרה גם מתוך האפליקציה, בדף היומן.</p></>}
        {state && !error && <>
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent">{state.muted ? <BellOff className="h-5 w-5" /> : <Bell className="h-5 w-5" />}</span>
          <h1 className="text-xl font-bold">{state.muted ? "עדכוני ההזמנות במייל מושתקים" : "עדכוני ההזמנות במייל פעילים"}</h1>
          <p className="text-sm text-muted-foreground" dir="auto">
            {state.muted ? "לא יישלחו יותר מיילים על אישור, שינוי או ביטול של הזמנות חדרים" : "נשלח מייל על כל אישור, שינוי וביטול של הזמנת חדר"} לכתובת <bdi dir="ltr">{state.email}</bdi>.
          </p>
          <p className="text-xs text-muted-foreground">הגישה לאפליקציה וההזמנות עצמן לא משתנות.</p>
          <Button className="h-12 w-full text-base" variant={state.muted ? "default" : "outline"} disabled={busy} onClick={toggle}>
            {busy && <Loader2 className="animate-spin" />}
            {state.muted ? "חידוש קבלת עדכונים" : "השתקת עדכונים"}
          </Button>
        </>}
      </section>
    </main>
  );
}