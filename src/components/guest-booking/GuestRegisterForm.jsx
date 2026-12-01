import { useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { GUEST_FIELD } from "@/lib/guestBooking";

// New customer: details, then the code sent to the email, then straight back to the booking.
export default function GuestRegisterForm({ onDone }) {
  const [f, setF] = useState({ first: "", last: "", phone: "", email: "", password: "" });
  const [step, setStep] = useState("form");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);
  const run = async (fn, fallback) => {
    setBusy(true); setError("");
    try { await fn(); } catch (err) { setError(err.message || fallback); }
    setBusy(false);
  };
  const register = (e) => { e.preventDefault(); run(async () => { await base44.auth.register({ email: f.email, password: f.password }); setStep("code"); }, "ההרשמה נכשלה"); };
  const verify = () => run(async () => {
    const result = await base44.auth.verifyOtp({ email: f.email, otpCode: code });
    if (result?.access_token) base44.auth.setToken(result.access_token);
    onDone(result, { name: `${f.first} ${f.last}`.trim(), phone: f.phone });
  }, "הקוד אינו נכון");
  const field = (id, label, props) => (
    <label className="block min-w-0 space-y-1.5 text-sm font-medium">{label}
      <input required className={GUEST_FIELD} value={f[id]} onChange={(e) => setF({ ...f, [id]: e.target.value })} {...props} />
    </label>
  );

  if (step === "code") {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-muted-foreground">שלחנו קוד בן 6 ספרות אל <span dir="ltr" className="font-semibold text-foreground">{f.email}</span></p>
        <div dir="ltr" className="flex justify-center">
          <InputOTP maxLength={6} value={code} onChange={setCode} autoFocus autoComplete="one-time-code">
            <InputOTPGroup>{[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}</InputOTPGroup>
          </InputOTP>
        </div>
        {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <Button onClick={verify} disabled={busy || code.length < 6} className="h-12 w-full rounded-xl text-base font-semibold">{busy && <Loader2 className="animate-spin" />}אימות והמשך</Button>
        <button type="button" className="text-sm text-muted-foreground underline underline-offset-4" onClick={() => run(async () => { await base44.auth.resendOtp(f.email); setResent(true); }, "השליחה נכשלה")}>
          {resent ? "הקוד נשלח שוב" : "לא קיבלתי קוד, לשלוח שוב"}
        </button>
      </div>
    );
  }
  return (
    <form onSubmit={register} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {field("first", "שם פרטי", { maxLength: 60, autoComplete: "given-name" })}
        {field("last", "שם משפחה", { maxLength: 60, autoComplete: "family-name" })}
      </div>
      {field("phone", "נייד", { type: "tel", dir: "ltr", maxLength: 20, autoComplete: "tel" })}
      {field("email", "מייל", { type: "email", dir: "ltr", maxLength: 150, autoComplete: "email" })}
      {field("password", "סיסמה (לפחות 8 תווים)", { type: "password", dir: "ltr", minLength: 8, autoComplete: "new-password" })}
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl text-base font-semibold">{busy && <Loader2 className="animate-spin" />}המשך לאימות המייל</Button>
    </form>
  );
}