import { Mail, Phone, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import useBrandTheme from "@/lib/useBrandTheme";
import AioLegal from "@/components/guest-aio/AioLegal";

const LOGO = "https://media.base44.com/images/public/6a1d5a36316988d9f113f88e/1c0d76342_1.png";
const link = "flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted";
// Where customers of the complex go: their room booking in the service app. Today it still asks for the Base44 sign-in;
// that changes when sign-in by AIO code is built.
export const MEMBER_PATH = "/room-booking";

// Same frame as the existing booking pages: header with the logo, the page, and the contact details at the bottom.
export default function AioShell({ contact, texts, children, hideMember = false }) {
  useBrandTheme();
  const site = /^https?:\/\//.test(texts?.footerSiteUrl || "") ? texts.footerSiteUrl : null;
  return (
    <div dir="rtl" className="landing-font flex min-h-screen w-full flex-col overflow-x-clip bg-background text-foreground">
      <a href="#main" className="a11y-skip rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">דלגו לתוכן</a>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3 md:py-4">
          <img src={LOGO} alt="Workies" className="h-9 w-auto" />
          <div>
            <p className="font-bold leading-tight">הזמנת חדר ישיבות או משרד</p>
            <p className="text-xs text-muted-foreground">וורקיז באר שבע</p>
          </div>
          {!hideMember && (
            <Link to={MEMBER_PATH} className="ms-auto flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold hover:bg-muted">
              <UserRound className="h-4 w-4" />אזור אישי<span className="hidden sm:inline"> ללקוחות המתחם</span>
            </Link>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-5 py-5 outline-none md:py-10">{children}</main>
      {texts && (
        <footer className="border-t border-border bg-card">
          <div className="mx-auto max-w-5xl space-y-2 px-5 py-4">
            <div className="flex flex-wrap gap-2">
              {contact?.phone && <a href={`tel:${contact.phone}`} className={link}><Phone className="h-4 w-4" /><span dir="ltr">{contact.phone}</span></a>}
              {contact?.email && <a href={`mailto:${contact.email}`} className={link}><Mail className="h-4 w-4" /><span dir="ltr" className="break-all">{contact.email}</span></a>}
            </div>
            {texts?.footerLine && (
              <p className="text-xs text-muted-foreground">
                {site ? <a href={site} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{texts.footerLine}</a> : texts.footerLine}
              </p>
            )}
            {!hideMember && (
              <p className="text-sm">לקוחות המתחם? <Link to={MEMBER_PATH} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">כניסה לאזור האישי</Link></p>
            )}
            <AioLegal texts={texts} />
          </div>
        </footer>
      )}
    </div>
  );
}