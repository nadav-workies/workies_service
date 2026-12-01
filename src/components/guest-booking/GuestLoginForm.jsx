import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loginWithMfa } from "@/lib/authMfa";
import { GUEST_FIELD } from "@/lib/guestBooking";

export default function GuestLoginForm({ onDone }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { onDone(await loginWithMfa(email, password)); }
    catch (err) { setError(err.message || "המייל או הסיסמה אינם נכונים"); setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">מייל
        <input required type="email" dir="ltr" autoComplete="email" className={GUEST_FIELD} value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">סיסמה
        <input required type="password" dir="ltr" autoComplete="current-password" className={GUEST_FIELD} value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl text-base font-semibold">{busy && <Loader2 className="animate-spin" />}כניסה והמשך</Button>
      <a href="/forgot-password" className="block text-center text-sm text-muted-foreground underline underline-offset-4">שכחתי סיסמה</a>
    </form>
  );
}