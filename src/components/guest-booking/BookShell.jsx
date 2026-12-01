import { useEffect, useRef } from "react";
import { Check, LogIn, CalendarCheck } from "lucide-react";
import { useAccount } from "@/lib/guestBooking";
import useBrandTheme from "@/lib/useBrandTheme";
import PreviewBanner from "@/components/room-booking/PreviewBanner";
import { cn } from "@/lib/utils";

const LOGO = "https://media.base44.com/images/public/6a1d5a36316988d9f113f88e/1c0d76342_1.png";

export default function BookShell({ steps = [], current = 0, children }) {
  // embed=1: the page sits inside another site, so it drops its header and reports its height to that site.
  const embed = new URLSearchParams(window.location.search).get("embed") === "1";
  const root = useRef(null);
  const { data: account } = useAccount();
  useBrandTheme();
  useEffect(() => {
    if (!embed || window.parent === window) return;
    const send = () => window.parent.postMessage({ type: "workies-book-height", height: root.current.offsetHeight }, "*");
    const observer = new ResizeObserver(send);
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [embed]);
  return (
    <div ref={root} dir="rtl" className={cn("landing-font w-full overflow-x-clip bg-background text-foreground", !embed && "min-h-screen")}>
      {account?.preview && <PreviewBanner name="לקוח מזדמן" />}
      {!embed && (
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3 md:py-4">
            <img src={LOGO} alt="Workies" className="h-9 w-auto" />
            <div>
              <p className="font-bold leading-tight">הזמנת חלל</p>
              <p className="text-xs text-muted-foreground">וורקיז באר שבע</p>
            </div>
            <a href={!account?.authed ? "/login?returnTo=/my-bookings" : account.guest ? "/my-bookings" : "/room-booking"}
              className="mr-auto flex h-11 items-center gap-1.5 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted">
              {account?.authed ? <CalendarCheck className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}{!account?.authed ? "כניסה" : account.guest ? "ההזמנות שלי" : "האזור שלי"}
            </a>
          </div>
        </header>
      )}
      {steps.length > 0 && (
        <ol className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto px-5 pt-4 text-sm md:pt-6">
          {steps.map((label, i) => (
            <li key={label} className="flex shrink-0 items-center gap-2">
              <span className={cn("flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                i < current && "border-primary bg-primary text-primary-foreground",
                i === current && "border-foreground bg-foreground text-background",
                i > current && "border-border text-muted-foreground")}>
                {i < current ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn(i === current ? "font-semibold" : "text-muted-foreground", i !== current && "hidden sm:inline")}>{label}</span>
              {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-border sm:w-10" />}
            </li>
          ))}
        </ol>
      )}
      <main className="mx-auto max-w-5xl px-5 py-5 md:py-10">{children}</main>
    </div>
  );
}