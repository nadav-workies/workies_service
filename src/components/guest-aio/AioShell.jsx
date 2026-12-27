import { Mail, Phone } from "lucide-react";
import useBrandTheme from "@/lib/useBrandTheme";
import AioLegal from "@/components/guest-aio/AioLegal";

const LOGO = "https://media.base44.com/images/public/6a1d5a36316988d9f113f88e/1c0d76342_1.png";
const link = "flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted";

// Same frame as the existing booking pages: header with the logo, the page, and the contact details at the bottom.
export default function AioShell({ contact, texts, children }) {
  useBrandTheme();
  const site = /^https?:\/\//.test(texts?.footerSiteUrl || "") ? texts.footerSiteUrl : null;
  return (
    <div dir="rtl" className="landing-font flex min-h-screen w-full flex-col overflow-x-clip bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3 md:py-4">
          <img src={LOGO} alt="Workies" className="h-9 w-auto" />
          <div>
            <p className="font-bold leading-tight">הזמנת חלל</p>
            <p className="text-xs text-muted-foreground">וורקיז באר שבע</p>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-5 md:py-10">{children}</main>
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
            <AioLegal texts={texts} />
          </div>
        </footer>
      )}
    </div>
  );
}