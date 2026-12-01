import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import GoogleIcon from "@/components/GoogleIcon";
import { cn } from "@/lib/utils";
import { signInWithProvider } from "@/lib/authMfaFlow";
import { saveDraft } from "@/lib/guestBooking";
import GuestLoginForm from "@/components/guest-booking/GuestLoginForm";
import GuestRegisterForm from "@/components/guest-booking/GuestRegisterForm";

// Sign-in at the booking step only. The choice is saved first, so it is still there after signing in.
export default function BookAuth({ draft, embed, onMfa }) {
  const [mode, setMode] = useState("register");
  const returnTo = window.location.pathname + window.location.search;
  const finish = (result, profile) => {
    saveDraft({ ...draft, profile });
    if (result?.mfa_required) return onMfa(result);
    window.location.href = returnTo;
  };
  const google = () => { saveDraft(draft); signInWithProvider("google", returnTo); };
  const tab = (id, label) => (
    <button type="button" onClick={() => setMode(id)} aria-pressed={mode === id}
      className={cn("h-10 flex-1 rounded-lg text-sm font-semibold transition", mode === id ? "bg-card shadow-sm" : "text-muted-foreground")}>{label}</button>
  );
  return (
    <section className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm md:p-7">
      <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800"><ShieldCheck className="h-5 w-5 shrink-0" />הבחירה שלך נשמרת. אחרי הכניסה ממשיכים מאותה נקודה.</p>
      <div className="flex gap-1 rounded-xl bg-muted p-1">{tab("register", "הזמנה ראשונה")}{tab("login", "כבר יש לי חשבון")}</div>
      {!embed && (
        <>
          <Button type="button" variant="outline" className="h-12 w-full rounded-xl text-base font-semibold" onClick={google}><GoogleIcon className="h-5 w-5" />המשך עם Google</Button>
          <p className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />או<span className="h-px flex-1 bg-border" /></p>
        </>
      )}
      {mode === "login" ? <GuestLoginForm onDone={finish} /> : <GuestRegisterForm onDone={finish} />}
    </section>
  );
}